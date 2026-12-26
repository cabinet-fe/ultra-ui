import { last } from '@cat-kit/core'
import {
  computed,
  ref,
  shallowRef,
  toValue,
  watch,
  type Component,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref
} from 'vue'

import type { ChatMessage, ChatTool, ChatToolCall, ChatToolMeta } from '../../chat/types'
import type { AiSidePanelTab } from '../../types'
import {
  resolveToolHeaderIcon,
  resolveToolMeta,
  resolveToolPanelTitle
} from '../_shared/tool-call-brief'

export interface UseChatPanelOptions {
  /** 会话消息列表 */
  messages: MaybeRefOrGetter<readonly ChatMessage[]>
  /** 按名称索引的工具定义或渲染元信息 */
  toolMap: MaybeRefOrGetter<Record<string, ChatTool | ChatToolMeta | undefined>>
  /** 按工具名覆写图标（可选，用于生成 panelTabs 图标） */
  toolIcons?: MaybeRefOrGetter<Record<string, Component> | undefined>
  /** 自定义工具名到图标的匹配器（可选，用于生成 panelTabs 图标） */
  toolIconMatcher?: MaybeRefOrGetter<((name: string) => Component | undefined) | undefined>
}

export interface UseChatPanelReturn {
  /** 所有 renderTo: 'panel' 的工具调用（按消息与片段出现顺序） */
  panelCalls: ComputedRef<readonly ChatToolCall[]>
  /** 当前未关闭标签页的面板工具调用列表 */
  openPanelCalls: ComputedRef<readonly ChatToolCall[]>
  /** 直接传给 UAiSidePanel :tabs 的标签页列表 */
  panelTabs: ComputedRef<AiSidePanelTab[]>
  /** 当前聚焦在侧边面板的工具调用 id；null 表示面板关闭 */
  activePanelCallId: Ref<string | null>
  /** 当前聚焦在侧边面板的工具调用 */
  activePanelCall: ComputedRef<ChatToolCall | null>
  /** 侧边面板是否处于打开状态 */
  panelOpen: ComputedRef<boolean>
  /** 打开面板并聚焦到指定工具调用（若曾被关闭标签页则重新纳入 tabs） */
  openPanel: (toolCallId: string) => void
  /** 关闭指定工具调用的标签页；若关闭的是当前激活项则切换相邻项，全部关闭时关闭面板 */
  closeTab: (toolCallId: string) => void
  /** 关闭侧边面板 */
  closePanel: () => void
}

/** 无面板工具时的共享空数组：引用稳定，避免流式增量期间反复触发下游 watch */
const NO_PANEL_CALLS: readonly ChatToolCall[] = []

/**
 * 管理 `renderTo: 'panel'` 工具调用的侧边面板状态：
 * 自动聚焦新出现的面板工具调用；支持多标签切换与单标签关闭；
 * 聚焦调用因清空或重新生成消失时自动回落最近一次调用或关闭。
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

  /** 被用户通过标签关闭按钮移除的调用 id（重新点「查看面板」可恢复） */
  const closedTabIds = shallowRef<ReadonlySet<string>>(new Set())

  const openPanelCalls = computed<readonly ChatToolCall[]>(() => {
    const calls = panelCalls.value
    const closed = closedTabIds.value
    if (!calls.length || !closed.size) return calls
    return calls.filter((call) => !closed.has(call.id))
  })

  const panelTabs = computed<AiSidePanelTab[]>(() => {
    const calls = openPanelCalls.value
    if (!calls.length) return []
    const map = toValue(options.toolMap)
    const icons = toValue(options.toolIcons)
    const matcher = toValue(options.toolIconMatcher)
    return calls.map((call) => {
      const tool = resolveToolMeta(call, map)
      return {
        key: call.id,
        label: resolveToolPanelTitle(call, tool),
        icon: resolveToolHeaderIcon(call, tool, icons, undefined, matcher),
        status: call.status
      }
    })
  })

  const activePanelCallId = ref<string | null>(null)

  const activePanelCall = computed<ChatToolCall | null>(() => {
    const id = activePanelCallId.value
    if (!id) return null
    return openPanelCalls.value.find((call) => call.id === id) ?? null
  })

  const panelOpen = computed(() => activePanelCall.value != null)

  let knownIds = new Set<string>(panelCalls.value.map((call) => call.id))

  watch(panelCalls, (calls) => {
    const added: ChatToolCall[] = []
    const nextKnown = new Set<string>()
    for (const call of calls) {
      nextKnown.add(call.id)
      if (!knownIds.has(call.id)) added.push(call)
    }
    knownIds = nextKnown

    // 清理已从消息历史中消失的关闭记录（清空 / 重新生成）
    if (closedTabIds.value.size) {
      let pruned = false
      const nextClosed = new Set<string>()
      for (const id of closedTabIds.value) {
        if (nextKnown.has(id)) nextClosed.add(id)
        else pruned = true
      }
      if (pruned) closedTabIds.value = nextClosed
    }

    // 出现新的面板工具调用时自动打开并聚焦最新一项
    if (added.length) {
      activePanelCallId.value = last(added)!.id
      return
    }

    // 聚焦调用消失时回落到最近未关闭的调用或关闭面板
    const activeId = activePanelCallId.value
    if (activeId && !openPanelCalls.value.some((call) => call.id === activeId)) {
      activePanelCallId.value = last(openPanelCalls.value)?.id ?? null
    }
  })

  const openPanel = (toolCallId: string) => {
    if (!panelCalls.value.some((call) => call.id === toolCallId)) return
    if (closedTabIds.value.has(toolCallId)) {
      const nextClosed = new Set(closedTabIds.value)
      nextClosed.delete(toolCallId)
      closedTabIds.value = nextClosed
    }
    activePanelCallId.value = toolCallId
  }

  const closeTab = (toolCallId: string) => {
    const openList = openPanelCalls.value
    const idx = openList.findIndex((call) => call.id === toolCallId)
    if (idx === -1) return

    const nextClosed = new Set(closedTabIds.value)
    nextClosed.add(toolCallId)
    closedTabIds.value = nextClosed

    if (activePanelCallId.value === toolCallId) {
      const fallback = openList[idx + 1] ?? openList[idx - 1]
      activePanelCallId.value = fallback?.id ?? null
    }
  }

  const closePanel = () => {
    activePanelCallId.value = null
  }

  return {
    panelCalls,
    openPanelCalls,
    panelTabs,
    activePanelCallId,
    activePanelCall,
    panelOpen,
    openPanel,
    closeTab,
    closePanel
  }
}
