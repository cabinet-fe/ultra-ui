import type { ChatAttachment, ChatMessage } from '../chat/types'
import type { AiMarkdownOptions } from './ai-markdown'

export interface AiBubbleProps {
  /** 待渲染的消息对象 */
  message: ChatMessage
  /** 指定渲染的文本内容（缺省由 message 推导） */
  content?: string
  /** 是否为最后一条可见消息 */
  isLast?: boolean
  /** 是否展示操作区 */
  showActions?: boolean
  /** 是否展示重新生成按钮 */
  showRegenerate?: boolean
  /** 是否允许编辑用户消息并重发 */
  editable?: boolean
  /** 本轮总用时（ms） */
  durationMs?: number
  /** smooth-mark Markdown 渲染定制配置 */
  rendererProps?: AiMarkdownOptions
}

export interface AiBubbleEmits {
  /** 重新生成回复 */
  (e: 'regenerate'): void
  /** 编辑用户消息并重发 */
  (e: 'edit', content: string, attachments?: ChatAttachment[]): void
  /** 复制消息正文 */
  (e: 'copy', content: string): void
  /** 点击附件或正文中的图片预览 */
  (e: 'preview-image', src: string, alt?: string): void
}
