import type { ChatToolMeta } from './chat/types'
import { AskQuestionRender } from './components/ai-question-card'
import {
  createQuestionToolMeta as createHeadlessQuestionToolMeta,
  type AskQuestionArgs,
  type AskQuestionResult,
  type CreateQuestionToolMetaOptions
} from './tools'

export * from './chat'
export * from './components'
export type * from './providers'
export { DEFAULT_AI_LOCALE, resolveLocale } from './components/_shared/locale'
export {
  DEFAULT_EXTENSIONS,
  sanitizeUrl,
  serializeTableMarkdown
} from './components/_shared/markdown'

/** 创建服务端 Session 模式下的提问工具渲染元信息（默认装配内置问答渲染器） */
export function createQuestionToolMeta(
  options: CreateQuestionToolMetaOptions = {}
): ChatToolMeta<AskQuestionArgs, AskQuestionResult> {
  return createHeadlessQuestionToolMeta({ ...options, render: options.render ?? AskQuestionRender })
}

export type {
  AskQuestionOption,
  AskQuestionItem,
  AskQuestionAnswer,
  AskQuestionResult,
  CreateQuestionToolMetaOptions
} from './tools'
export type * from './types'
