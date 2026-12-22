import {
  computed,
  inject,
  type Component,
  type ComputedRef,
  type InjectionKey,
  type Ref,
  type Slots
} from 'vue'

import type {
  ChatInteraction,
  ChatInteractionResolution,
  ChatTool,
  ChatToolMeta
} from '../../chat/types'
import type { AskQuestionItem } from '../../tools'
import type { AiMarkdownOptions } from '../../types/ai-markdown'
import { DEFAULT_AI_LOCALE, resolveLocale, type AiLocale } from './locale'

export interface AiChatContext {
  /** 使用方提供的插槽（用于 tool-<name> 动态插槽） */
  slots?: Slots
  /** 按 name 索引的工具定义或渲染元信息（解析 icon/label/render/summarize/autoCollapse） */
  tools?: ComputedRef<Record<string, ChatTool | ChatToolMeta | undefined>>
  /** 宿主覆盖的 toolName → icon；缺省走包内分词规则 */
  toolIcons?: ComputedRef<Record<string, Component> | undefined>
  /** 自定义工具名到图标的匹配器 */
  toolIconMatcher?: ComputedRef<((name: string) => Component | undefined) | undefined>
  /** 默认 Markdown 渲染选项 */
  rendererProps?: ComputedRef<AiMarkdownOptions | undefined>
  /** 国际化文案词典 */
  locale?: ComputedRef<AiLocale>
  /** 打开右侧面板并聚焦到指定工具调用 */
  openPanel?: (toolCallId: string) => void
  /** 打开图片全屏预览 */
  previewImage?: (src: string, alt?: string) => void
  /** 当前挂起的人机交互队列（审批 / 提问 / 自定义） */
  pendingInteractions?: Ref<ChatInteraction[]>
  /** 按 callId 索引的 session 关联提问列表（提问提交后仍留在流内展示） */
  questionCalls?: Ref<Record<string, AskQuestionItem[]>>
  /** 已提交交互的本地结果缓存（按 interaction.id 或 callId 索引） */
  resolvedInteractions?: Ref<Record<string, ChatInteractionResolution>>
  /** 统一响应挂起交互 */
  respondInteraction?: (id: string, ok: boolean, value?: unknown) => void
  /** 宿主是否在底部停靠区统一承接提问与授权交互 */
  dockInteractions?: boolean
  /** 当前已在底部停靠区承接的调用 callId 集合 */
  dockedInteractionCallIds?: ComputedRef<ReadonlySet<string>>
}

export const AiChatDIKey: InjectionKey<AiChatContext> = Symbol('AiChatDIKey')

/** 解析组件生效文案（组件显式覆盖 > DI 词典 > 默认中文词典） */
export function useAiLocale(override?: () => Partial<AiLocale> | undefined): ComputedRef<AiLocale> {
  const di = inject(AiChatDIKey, undefined)
  return computed(() => {
    const base = di?.locale?.value ?? DEFAULT_AI_LOCALE
    const local = override?.()
    if (!local) return base
    return resolveLocale({ ...base, ...local })
  })
}
