import type { LexicalEditor } from 'lexical'

import type { RichTextImageConfig } from '../../types'
import { failImageUpload, completeImageUpload, insertImageFiles } from './image-node'

/** 默认单文件上限 10MB */
const DEFAULT_MAX_SIZE = 10 * 1024 * 1024

export type ImageSourceResolver = (file: File) => Promise<string>

/**
 * 由图片配置得到「文件 → 图片地址」的解析函数：
 * - `base64`：本地 FileReader 转 data URL，不上传，适合小图与离线场景
 * - `upload`：交给宿主上传，返回 http(s) / 相对路径等可访问地址
 * 两者都未配置时返回 null（不提供图片能力）。
 */
export function createImageResolver(
  config: RichTextImageConfig | false | undefined
): ImageSourceResolver | null {
  if (!config) return null
  if (config.base64) {
    return (file) =>
      new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
          const result = reader.result
          if (typeof result === 'string') resolve(result)
          else reject(new Error('读取图片失败'))
        }
        reader.onerror = () => reject(reader.error ?? new Error('读取图片失败'))
        reader.readAsDataURL(file)
      })
  }
  if (config.upload) {
    const upload = config.upload
    return (file) => upload(file)
  }
  return null
}

export function imageMaxSize(config: RichTextImageConfig | false | undefined): number {
  if (!config) return DEFAULT_MAX_SIZE
  return config.maxSize ?? DEFAULT_MAX_SIZE
}

export function formatSize(bytes: number): string {
  const mb = bytes / 1024 / 1024
  return mb >= 1 ? `${Number(mb.toFixed(1))}MB` : `${Math.ceil(bytes / 1024)}KB`
}

export interface ImageInsertError {
  file: File
  reason: string
}

/**
 * 插入图片文件：先以本地预览占位（带 loading 遮罩），逐张调用 resolve 换成正式地址；
 * 超过大小上限的跳过并回报，单张失败移除该占位、不影响其它图片。
 */
export async function insertImagesWithResolver(
  editor: LexicalEditor,
  files: File[],
  resolve: ImageSourceResolver,
  maxSize: number
): Promise<ImageInsertError[]> {
  const errors: ImageInsertError[] = []
  const accepted: File[] = []

  for (const file of files) {
    if (file.size > maxSize) {
      errors.push({ file, reason: `「${file.name}」超过 ${formatSize(maxSize)}` })
    } else {
      accepted.push(file)
    }
  }

  if (!accepted.length) return errors

  const inserted = insertImageFiles(editor, accepted)

  const results = await Promise.allSettled(
    inserted.map(async ({ key, file }) => {
      const src = await resolve(file)
      completeImageUpload(editor, key, src)
    })
  )

  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      const { key, file } = inserted[index]!
      failImageUpload(editor, key)
      const reason = result.reason instanceof Error ? result.reason.message : '上传失败'
      errors.push({ file, reason: `「${file.name}」${reason}` })
    }
  })

  return errors
}

/** 从粘贴 / 拖拽事件里筛出图片文件；没有图片时返回空数组，交回默认行为 */
export function pickImageFiles(files: FileList | null | undefined): File[] {
  if (!files?.length) return []
  return Array.from(files).filter((file) => file.type.startsWith('image/'))
}
