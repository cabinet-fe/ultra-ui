import type { FormComponentProps } from '@veltra/utils'

export type RichTextFormat = 'html' | 'json'

/**
 * 图片上传函数：接收文件，返回 `<img src>` 可直接使用的地址，
 * 可返回 http(s) 链接、相对路径、data URL 或 blob URL；抛错表示上传失败
 */
export type RichTextImageUploader = (file: File) => Promise<string>

/** 图片能力配置；`image` 不传或传 `false` 时不提供任何图片插入入口 */
export interface RichTextImageConfig {
  /** 上传函数：文件落到服务器后返回访问地址（链接渲染） */
  upload?: RichTextImageUploader
  /** 不经服务端，直接把文件读成 base64 data URL 写入内容；与 upload 同时配置时优先 */
  base64?: boolean
  /** 单个文件大小上限（字节），默认 10MB */
  maxSize?: number
  /** 插入失败（超限 / 上传报错）回调，缺省只打印到控制台 */
  onError?: (error: RichTextImageError) => void
}

/** 单张图片插入失败的信息 */
export interface RichTextImageError {
  file: File
  /** 可直接展示给用户的原因 */
  reason: string
}

export type ToolbarItem =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'code'
  | 'heading'
  | 'bullet-list'
  | 'ordered-list'
  | 'blockquote'
  | 'code-block'
  | 'link'
  | 'image'
  | 'undo'
  | 'redo'
  | '|'

export interface RichTextEditorProps extends FormComponentProps {
  modelValue?: string
  format?: RichTextFormat
  toolbar?: ToolbarItem[]
  placeholder?: string
  /**
   * 图片能力。不传或 `false` 时工具栏不渲染图片按钮，粘贴 / 拖拽图片文件也不处理；
   * 只有配置了 `upload` 或 `base64` 才允许插入图片
   */
  image?: false | RichTextImageConfig
}

export interface RichTextEditorEmits {
  (e: 'update:modelValue', value: string): void
}
