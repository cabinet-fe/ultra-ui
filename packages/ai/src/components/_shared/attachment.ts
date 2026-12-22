import { safeRun } from '@cat-kit/core'

import type { ChatAttachment, ChatAttachmentResolver } from '../../chat/types'

/** 仅允许位图格式作为图片附件；SVG 按纯文本源码提取以规避潜在脚本风险 */
const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'avif', 'ico'])

const SVG_MIME_RE = /^image\/svg\+xml\b/i
const SVG_DATA_URL_RE = /^data:image\/svg(?:\+|%2b)xml[;,]/i

/** 读取非图片文本附件时允许提取的最大字节数（512KB） */
const MAX_TEXT_BYTES = 512 * 1024

let fallbackIdSeq = 0

function createAttachmentId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  fallbackIdSeq += 1
  return `att-${Date.now().toString(36)}-${fallbackIdSeq}`
}

function getExtension(name: string): string {
  const idx = name.lastIndexOf('.')
  return idx === -1 ? '' : name.slice(idx + 1).toLowerCase()
}

export function isImageAttachment(
  att: Pick<Partial<ChatAttachment>, 'name' | 'mimeType' | 'dataUrl'>
): boolean {
  if (att.mimeType) {
    if (SVG_MIME_RE.test(att.mimeType)) return false
    if (att.mimeType.startsWith('image/')) return true
  }
  if (att.dataUrl) {
    if (SVG_DATA_URL_RE.test(att.dataUrl)) return false
    if (att.dataUrl.startsWith('data:image/')) return true
  }
  return att.name ? IMAGE_EXTS.has(getExtension(att.name)) : false
}

/** 无扩展名附件的徽标兜底文案 */
const NO_EXT_BADGE = 'FILE'

/** 附件扩展名徽标文案：输入区与消息气泡共用（notes.md → MD、data.zip → ZIP） */
export function getAttachmentExtBadge(att: Pick<ChatAttachment, 'name'>): string {
  const idx = att.name.lastIndexOf('.')
  // 无扩展名：没有点、点在开头（.gitignore 类隐藏文件）或结尾（archive.）
  if (idx <= 0 || idx === att.name.length - 1) return NO_EXT_BADGE
  return att.name.slice(idx + 1).toUpperCase()
}

/** 格式化文件字节大小（修正 1023.95 KB 等四舍五入进位边界） */
export function formatAttachmentSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let index = 0
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024
    index++
  }
  if (Math.round(value) >= 1024 && index < units.length - 1) {
    value /= 1024
    index++
  }
  const rounded = Math.round(value * 10) / 10
  return `${rounded < 10 && !Number.isInteger(rounded) ? rounded.toFixed(1) : Math.round(value)} ${units[index]}`
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '')
    reader.onerror = () => reject(reader.error ?? new Error('读取图片失败'))
    reader.readAsDataURL(file)
  })
}

/** 尝试在本地从二进制内容提取 UTF-8 文本；二进制或非法 UTF-8 返回 undefined */
function extractLocalText(buffer: ArrayBuffer): string | undefined {
  if (buffer.byteLength === 0) return undefined
  const truncated = buffer.byteLength > MAX_TEXT_BYTES
  const view = new Uint8Array(buffer, 0, truncated ? MAX_TEXT_BYTES : buffer.byteLength)
  if (view.includes(0)) return undefined

  // 截断时传 stream: true，避免多字节 UTF-8（如中文）在 512KB 边界被劈开触发解码失败
  const text = safeRun(() =>
    new TextDecoder('utf-8', { fatal: true }).decode(view, { stream: truncated })
  )
  if (text === undefined) return undefined
  return truncated ? `${text}\n...(文件过大，已截断)` : text
}

export type LocalChatAttachment = ChatAttachment & { id: string }

/**
 * 将本地 File 转为 ChatAttachment：
 * - 位图图片转为 base64 dataUrl（可直传模型接口）
 * - 非图片（含 SVG）仅切片读取前 512KB+1 字节提取 UTF-8 文本，避免大文件内存尖峰
 */
async function readFileAsAttachment(
  file: File,
  resolveAttachment?: ChatAttachmentResolver
): Promise<LocalChatAttachment> {
  if (resolveAttachment) {
    const custom = await resolveAttachment(file)
    if (custom) {
      return { ...custom, id: custom.id || createAttachmentId() }
    }
  }

  const id = createAttachmentId()
  if (isImageAttachment({ name: file.name, mimeType: file.type })) {
    const dataUrl = await readFileAsDataUrl(file)
    return { id, name: file.name, mimeType: file.type || 'image/png', size: file.size, dataUrl }
  }

  const buffer = await file.slice(0, MAX_TEXT_BYTES + 1).arrayBuffer()
  const textContent = extractLocalText(buffer)
  return {
    id,
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    dataUrl: '',
    ...(textContent !== undefined ? { textContent } : {})
  }
}

export interface AttachmentReadRejection {
  file: File
  reason: 'too-large' | 'read-failed'
  message: string
}

export interface AttachmentReadReport {
  accepted: LocalChatAttachment[]
  rejected: AttachmentReadRejection[]
}

/** 批量读取本地 File 为附件，返回成功与被拒明细供上层展示精准反馈 */
export async function readFilesWithReport(
  files: File[],
  maxAttachmentSize = 10 * 1024 * 1024,
  resolveAttachment?: ChatAttachmentResolver
): Promise<AttachmentReadReport> {
  const accepted: LocalChatAttachment[] = []
  const rejected: AttachmentReadRejection[] = []
  const validFiles: File[] = []

  for (const file of files) {
    if (file.size > maxAttachmentSize) {
      rejected.push({
        file,
        reason: 'too-large',
        message: `附件 ${file.name} 超过大小限制（${formatAttachmentSize(maxAttachmentSize)}）`
      })
    } else {
      validFiles.push(file)
    }
  }

  if (!validFiles.length) return { accepted, rejected }

  const results = await Promise.allSettled(
    validFiles.map((file) => readFileAsAttachment(file, resolveAttachment))
  )
  for (let i = 0; i < results.length; i++) {
    const result = results[i]!
    const file = validFiles[i]!
    if (result.status === 'fulfilled') {
      accepted.push(result.value)
    } else {
      rejected.push({
        file,
        reason: 'read-failed',
        message:
          result.reason instanceof Error
            ? `附件 ${file.name} 读取失败：${result.reason.message}`
            : `附件 ${file.name} 读取失败`
      })
    }
  }

  return { accepted, rejected }
}

/** 批量将本地 File 转为 ChatAttachment（超限或读取失败时打印警告并忽略） */
export async function readFilesAsAttachments(
  files: File[],
  maxAttachmentSize = 10 * 1024 * 1024,
  logPrefix = 'UAiChat'
): Promise<LocalChatAttachment[]> {
  const { accepted, rejected } = await readFilesWithReport(files, maxAttachmentSize)
  for (const item of rejected) {
    console.warn(`[${logPrefix}] ${item.message}，已忽略`)
  }
  return accepted
}
