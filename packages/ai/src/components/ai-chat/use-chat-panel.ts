import { last } from '@cat-kit/core'
import {
  computed,
  ref,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref
} from 'vue'

import type { ChatMessage, ChatTool, ChatToolCall, ChatToolMeta } from '../../chat/types'
import { resolveToolMeta } from '../_shared/tool-call-brief'

export interface UseChatPanelOptions {
  /** 会话消息列表 */
  messages: MaybeRefOrGetter<readonly ChatMessage[]>
  /** 按名称索引的工具定义或渲染元信息 */
  toolMap: MaybeRefOrGetter<Record<string, ChatTool | ChatToolMeta | undefined>>
}

export interface UseChatPanelReturn {
  /** 所有 renderTo: 'panel' 的工具调用（按消息与片段出现顺序） */
  panelCalls: ComputedRef<readonly ChatToolCall[]>
  /** 当前聚焦在侧边面板的工具调用 id；null 表示面板关闭 */
  activePanelCallId: Ref<string | null>
  /** 当前聚焦在侧边面板的工具调用 */
  activePanelCall: ComputedRef<ChatToolCall | null>
  /** 侧边面板是否处于打开状态 */
  panelOpen: ComputedRef<boolean>
  /** 打开面板并聚焦到指定工具调用 */
  openPanel: (toolCallId: string) => void
  /** 关闭侧边面板 */
  closePanel: () => void
}

/** 无面板工具时的共享空数组：引用稳定，避免流式增量期间反复触发下游 watch */
const NO_PANEL_CALLS: readonly ChatToolCall[] = []

/**
 * 管理 `renderTo: 'panel'` 工具调用的侧边面板状态：
 * 自动聚焦新出现的面板工具调用；聚焦调用因清空或重新生成消失时自动回落最近一次调用或关闭。
 */
export function useChatPanel(options: UseChatPanelOptions): UseChatPanelReturn {
  /** 存在至少一个声明 renderTo: 'panel' 的工具时才扫描消息，避免流式期间无谓遍历 */
  const hasPanelTools = computed(() =>
    Object.values(toValue(options.toolMap)).some((tool) => tool?.renderTo === 'panel')
  )

  const panelCalls = computed<readonly ChatToolCall[]>(() => {
    if (!hasPanelTools.value) return NO_PANEL_CALLS
    const map = toValue(options.toolMap)
    const calls: ChatToolCall[] = []
    for (const msg of toValue(options.messages)) {
      if (msg.role !== 'assistant') continue
      for (const part of msg.parts) {
        if (part.type === 'tool' && resolveToolMeta(part.toolCall, map)?.renderTo === 'panel') {
          calls.push(part.toolCall)
        }
      }
    }
    return calls
  })

  const activePanelCallId = ref<string | null>(null)

  const activePanelCall = computed<ChatToolCall | null>(() => {
    const id = activePanelCallId.value
    if (!id) return null
    return panelCalls.value.find((call) => call.id === id) ?? null
  })

  const panelOpen = computed(() => activePanelCall.value != null)

  // 出现新的面板工具调用时自动打开并聚焦
  watch(
    () => last(panelCalls.value)?.id,
    (id) => {
      if (id) activePanelCallId.value = id
    }
  )

  // 聚焦调用消失（清空消息 / 重新生成）时回落到最近调用或关闭面板
  watch(panelCalls, (calls) => {
    const id = activePanelCallId.value
    if (id && !calls.some((call) => call.id === id)) {
      activePanelCallId.value = last(calls)?.id ?? null
    }
  })

  const openPanel = (toolCallId: string) => {
    if (panelCalls.value.some((call) => call.id === toolCallId)) {
      activePanelCallId.value = toolCallId
    }
  }

  const closePanel = () => {
    activePanelCallId.value = null
  }

  return { panelCalls, activePanelCallId, activePanelCall, panelOpen, openPanel, closePanel }
}
