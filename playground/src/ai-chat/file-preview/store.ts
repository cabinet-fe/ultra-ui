import type { FileViewerItem, FileViewerKind } from '@veltra/desktop'
import { shallowRef } from 'vue'

export interface UploadedFileSummary {
  fileId: string
  name: string
  kind: FileViewerKind
  mime: string
  size: number
  uploadedAt: number
}

export interface UploadedFileRecord extends UploadedFileSummary {
  /** 原始本地文件，供 UFileViewer 直接渲染预览 */
  file: File
}

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'avif', 'ico'])
const VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'm4v', 'ogv', 'mkv'])
const SHEET_EXTS = new Set(['xlsx', 'xlsm', 'xlsb', 'csv'])

function getExtension(name: string): string {
  const idx = name.lastIndexOf('.')
  return idx === -1 ? '' : name.slice(idx + 1).toLowerCase()
}

/** 按文件名后缀与 MIME 推断 UFileViewer 预览类别 */
export function inferPreviewKind(name: string, mime = ''): FileViewerKind {
  const ext = getExtension(name)
  if (IMAGE_EXTS.has(ext) || mime.startsWith('image/')) return 'image'
  if (VIDEO_EXTS.has(ext) || mime.startsWith('video/')) return 'video'
  if (ext === 'pdf' || mime === 'application/pdf') return 'pdf'
  if (SHEET_EXTS.has(ext)) return 'sheet'
  if (ext === 'docx') return 'docx'
  if (ext === 'ofd') return 'ofd'
  return 'text'
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let val = bytes / 1024
  let idx = 0
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024
    idx++
  }
  return `${val >= 10 ? Math.round(val) : val.toFixed(1)} ${units[idx]}`
}

/** 内存注册表：保留用户上传的原始 File 引用，不把二进制内容塞进 LLM 上下文 */
const registry = new Map<string, UploadedFileRecord>()

/** 供 UI 与预览面板响应的轻量文件摘要 */
export const uploadedFiles = shallowRef<UploadedFileSummary[]>([])

let fileSeq = 0

function toSummary(record: UploadedFileRecord): UploadedFileSummary {
  return {
    fileId: record.fileId,
    name: record.name,
    kind: record.kind,
    mime: record.mime,
    size: record.size,
    uploadedAt: record.uploadedAt
  }
}

function syncSummaries(): void {
  uploadedFiles.value = Array.from(registry.values(), toSummary)
}

/** 登记本地上传文件；支持传 fixedId 与 Excel 分析注册表共用同一 fileId */
export function registerUploadedFile(file: File, fixedId?: string): UploadedFileSummary {
  const fileId = fixedId ?? `file_${++fileSeq}`
  const mime = file.type || ''
  const record: UploadedFileRecord = {
    fileId,
    name: file.name,
    kind: inferPreviewKind(file.name, mime),
    mime,
    size: file.size,
    uploadedAt: Date.now(),
    file
  }
  registry.set(fileId, record)
  syncSummaries()
  return toSummary(record)
}

export function removeUploadedFile(fileId: string): void {
  if (registry.delete(fileId)) syncSummaries()
}

export function clearUploadedFiles(): void {
  if (!registry.size) return
  registry.clear()
  syncSummaries()
}

export function listUploadedFileSummaries(): UploadedFileSummary[] {
  return Array.from(registry.values(), toSummary)
}

export function getUploadedFile(fileId: string): UploadedFileRecord | undefined {
  return registry.get(fileId)
}

/** 按 fileId 或文件名查找记录（同名取最近上传的一份） */
export function findUploadedFile(
  ref: string,
  pool?: readonly UploadedFileRecord[]
): UploadedFileRecord | undefined {
  const query = ref.trim()
  if (!query) return undefined
  const source = pool ?? Array.from(registry.values())
  const byId = source.find((item) => item.fileId === query)
  if (byId) return byId

  const exactByName = [...source].reverse().find((item) => item.name === query)
  if (exactByName) return exactByName

  const lower = query.toLowerCase()
  return [...source].reverse().find((item) => item.name.toLowerCase() === lower)
}

/** 解析要预览的文件列表：缺省返回全部已上传文件；传入 fileRefs 时按 ID 或文件名匹配并去重 */
export function resolveUploadedFiles(fileRefs?: string[]): UploadedFileRecord[] {
  const all = Array.from(registry.values())
  if (!all.length) {
    throw new Error('当前尚未上传可预览的文件，请先上传文件后再试')
  }

  const normalized = (fileRefs ?? []).map((item) => item.trim()).filter(Boolean)
  if (!normalized.length) return all

  const matched: UploadedFileRecord[] = []
  const seen = new Set<string>()
  const missing: string[] = []

  for (const ref of normalized) {
    const found = findUploadedFile(ref, all)
    if (!found) {
      missing.push(ref)
      continue
    }
    if (!seen.has(found.fileId)) {
      seen.add(found.fileId)
      matched.push(found)
    }
  }

  if (missing.length) {
    const available = all.map((f) => `${f.fileId} (${f.name})`).join('、')
    throw new Error(`未找到文件「${missing.join('、')}」（当前已上传：${available}）`)
  }

  return matched
}

export function toFileViewerItem(record: UploadedFileRecord): FileViewerItem {
  return {
    id: record.fileId,
    name: record.name,
    src: record.file,
    kind: record.kind,
    mime: record.mime || undefined,
    size: record.size
  }
}
