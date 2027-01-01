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

import { parseToolResult } from '../../chat/message-helpers'
import type {
  ChatMessage,
  ChatMessageStatus,
  ChatTool,
  ChatToolCall,
  ChatToolCallStatus,
  ChatToolMeta,
  ChatToolPanelAutoOpen
} from '../../chat/types'
import type { AiChatPanelPolicy, AiSidePanelTab } from '../../types'
import {
  isSettledStatus,
  parseToolCallArgs,
  resolveToolCallName,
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
  /** 多标签复用、数量上限与自动打开策略 */
  panelPolicy?: MaybeRefOrGetter<AiChatPanelPolicy | undefined>
}

export interface UseChatPanelReturn {
  /** 所有 renderTo: 'panel' 的工具调用（按消息与片段出现顺序） */
  panelCalls: ComputedRef<readonly ChatToolCall[]>
  /** 当前已打开标签页绑定的面板工具调用列表 */
  openPanelCalls: ComputedRef<readonly ChatToolCall[]>
  /** 直接传给 UAiSidePanel :tabs 的标签页列表 */
  panelTabs: ComputedRef<AiSidePanelTab[]>
  /** 当前激活标签页 key；null 表示面板关闭 */
  activeTabKey: Ref<string | null>
  /** 当前聚焦在侧边面板的工具调用 id；null 表示面板关闭 */
  activePanelCallId: ComputedRef<string | null>
  /** 当前聚焦在侧边面板的工具调用 */
  activePanelCall: ComputedRef<ChatToolCall | null>
  /** 侧边面板是否处于打开状态 */
  panelOpen: ComputedRef<boolean>
  /** 打开面板并聚焦到指定工具调用（同 key 标签存在时复用并切换到该调用快照） */
  openPanel: (toolCallId: string) => void
  /** 切换激活标签页（按标签 key） */
  selectTab: (tabKey: string) => void
  /** 关闭指定标签页（按标签 key）；若关闭的是当前激活项则切换相邻项，全部关闭时关闭面板 */
  closeTab: (tabKey: string) => void
  /** 关闭侧边面板 */
  closePanel: () => void
}

interface PanelCallRecord {
  call: ChatToolCall
  /** 显式读取 status 以便直接原地变更 toolCall.status 时触发 watch */
  callStatus: ChatToolCallStatus
  messageId: string
  messageStatus: ChatMessageStatus
}

interface OpenPanelTab {
  key: string
  callId: string
  lastUsedSeq: number
}

const DEFAULT_MAX_TABS = 6
const DEFAULT_TAB_MODE = 'call'
const DEFAULT_AUTO_OPEN: ChatToolPanelAutoOpen = 'success'
const DEFAULT_MAX_AUTO_FOCUS_PER_TURN = 1
const SINGLE_TAB_KEY = '__single__'

/** 无面板工具时的共享空数组：引用稳定，避免流式增量期间反复触发下游 watch */
const NO_PANEL_RECORDS: readonly PanelCallRecord[] = []
const NO_PANEL_CALLS: readonly ChatToolCall[] = []

function resolveMaxTabs(raw: number | undefined): number {
  if (raw === undefined) return DEFAULT_MAX_TABS
  if (raw <= 0 || !Number.isFinite(raw)) return Number.POSITIVE_INFINITY
  return Math.floor(raw)
}

function resolveMaxAutoFocus(raw: number | undefined): number {
  if (raw === undefined) return DEFAULT_MAX_AUTO_FOCUS_PER_TURN
  if (!Number.isFinite(raw)) return Number.POSITIVE_INFINITY
  return Math.max(0, Math.floor(raw))
}

function resolveTabSpec(
  call: ChatToolCall,
  tool: ChatTool | ChatToolMeta | undefined,
  policy: AiChatPanelPolicy | undefined
): { key: string; autoOpen: ChatToolPanelAutoOpen } {
  const args = parseToolCallArgs(call)
  const result = parseToolResult(call.result)
  const override = policy?.resolve?.({ toolCall: call, tool, args, result })

  let key = override?.key
  if (!key) {
    const toolKey = tool?.panelKey
    if (typeof toolKey === 'function') {
      key = toolKey(args, call, result)
    } else if (typeof toolKey === 'string') {
      key = toolKey
    }
  }
  if (!key) {
    const tabMode = policy?.tabMode ?? DEFAULT_TAB_MODE
    if (tabMode === 'single') key = SINGLE_TAB_KEY
    else if (tabMode === 'tool') key = resolveToolCallName(call)
    else key = call.id
  }

  const autoOpen =
    override?.autoOpen ?? tool?.panelAutoOpen ?? policy?.defaultAutoOpen ?? DEFAULT_AUTO_OPEN
  return { key, autoOpen }
}

function evictOverflow(
  tabs: OpenPanelTab[],
  maxTabs: number,
  keepKey: string,
  activeKey: string | null
): void {
  while (tabs.length > maxTabs) {
    let victimIdx = -1
    let oldestSeq = Number.POSITIVE_INFINITY
    for (let i = 0; i < tabs.length; i += 1) {
      const tab = tabs[i]!
      if (tab.key === keepKey || tab.key === activeKey) continue
      if (tab.lastUsedSeq < oldestSeq) {
        oldestSeq = tab.lastUsedSeq
        victimIdx = i
      }
    }
    if (victimIdx === -1) break
    tabs.splice(victimIdx, 1)
  }
}

/** 将同一调用 id 在参数/结果完备后变更的语义 key 原地迁移，若目标 key 已存在则合并去重 */
function migrateTabKey(
  tabs: OpenPanelTab[],
  callId: string,
  nextKey: string,
  activeKey: string | null
): { changed: boolean; activeKey: string | null } {
  const idx = tabs.findIndex((item) => item.callId === callId)
  if (idx === -1) return { changed: false, activeKey }
  const tab = tabs[idx]!
  if (tab.key === nextKey) return { changed: false, activeKey }

  const nextActiveKey = activeKey === tab.key ? nextKey : activeKey
  const dupIdx = tabs.findIndex((item, i) => i !== idx && item.key === nextKey)
  if (dupIdx >= 0) {
    const existing = tabs[dupIdx]!
    const preferCurrent =
      activeKey === tab.key ||
      (activeKey !== existing.key && tab.lastUsedSeq >= existing.lastUsedSeq)
    tabs[dupIdx] = {
      key: nextKey,
      callId: preferCurrent ? tab.callId : existing.callId,
      lastUsedSeq: Math.max(tab.lastUsedSeq, existing.lastUsedSeq)
    }
    tabs.splice(idx, 1)
  } else {
    tabs[idx] = { key: nextKey, callId: tab.callId, lastUsedSeq: tab.lastUsedSeq }
  }
  return { changed: true, activeKey: nextActiveKey }
}

/**
 * 管理 `renderTo: 'panel'` 工具调用的侧边面板状态：
 * 支持语义 key 复用标签页、基于用户访问序的 LRU 数量上限淘汰、
 * 按工具/宿主策略控制自动打开时机、单轮自动抢焦点节流，以及历史会话回填不误弹面板。
 */
export function useChatPanel(options: UseChatPanelOptions): UseChatPanelReturn {
  /** 存在至少一个声明 renderTo: 'panel' 的工具时才扫描消息，避免流式期间无谓遍历 */
  const hasPanelTools = computed(() =>
    Object.values(toValue(options.toolMap)).some((tool) => tool?.renderTo === 'panel')
  )

  const panelRecords = computed<readonly PanelCallRecord[]>(() => {
    if (!hasPanelTools.value) return NO_PANEL_RECORDS
    const map = toValue(options.toolMap)
    const records: PanelCallRecord[] = []
    for (const msg of toValue(options.messages)) {
      if (msg.role !== 'assistant') continue
      for (const part of msg.parts) {
        if (part.type === 'tool' && resolveToolMeta(part.toolCall, map)?.renderTo === 'panel') {
          records.push({
            call: part.toolCall,
            callStatus: part.toolCall.status,
            messageId: msg.id,
            messageStatus: msg.status
          })
        }
      }
    }
    return records
  })

  const panelCalls = computed<readonly ChatToolCall[]>(() => {
    const records = panelRecords.value
    return records.length ? records.map((item) => item.call) : NO_PANEL_CALLS
  })

  const panelCallMap = computed(() => {
    const map = new Map<string, ChatToolCall>()
    for (const record of panelRecords.value) {
      map.set(record.call.id, record.call)
    }
    return map
  })

  const openTabs = shallowRef<OpenPanelTab[]>([])
  const activeTabKey = ref<string | null>(null)

  const openPanelCalls = computed<readonly ChatToolCall[]>(() => {
    const tabs = openTabs.value
    if (!tabs.length) return NO_PANEL_CALLS
    const byId = panelCallMap.value
    const calls: ChatToolCall[] = []
    for (const tab of tabs) {
      const call = byId.get(tab.callId)
      if (call) calls.push(call)
    }
    return calls
  })

  const panelTabs = computed<AiSidePanelTab[]>(() => {
    const tabs = openTabs.value
    if (!tabs.length) return []
    const byId = panelCallMap.value
    const map = toValue(options.toolMap)
    const icons = toValue(options.toolIcons)
    const matcher = toValue(options.toolIconMatcher)
    const items: AiSidePanelTab[] = []
    for (const tab of tabs) {
      const call = byId.get(tab.callId)
      if (!call) continue
      const tool = resolveToolMeta(call, map)
      items.push({
        key: tab.key,
        label: resolveToolPanelTitle(call, tool),
        icon: resolveToolHeaderIcon(call, tool, icons, undefined, matcher),
        status: call.status
      })
    }
    return items
  })

  const activePanelCall = computed<ChatToolCall | null>(() => {
    const key = activeTabKey.value
    if (!key) return null
    const tab = openTabs.value.find((item) => item.key === key)
    return tab ? (panelCallMap.value.get(tab.callId) ?? null) : null
  })

  const activePanelCallId = computed<string | null>(() => activePanelCall.value?.id ?? null)
  const panelOpen = computed(() => activePanelCall.value != null)

  let useSeq = 0
  const nextUseSeq = () => (useSeq += 1)

  const knownCallStatuses = new Map<string, ChatToolCallStatus>(
    panelRecords.value.map((item) => [item.call.id, item.call.status])
  )
  const liveMessageIds = new Set<string>()
  const autoFocusCounts = new Map<string, number>()

  /**
   * 新增或复用标签页：
   * 仅在获得焦点时推进 lastUsedSeq，后台静默创建的标签记为 0，
   * 确保淘汰时优先移除用户从未查看过的后台标签（同为 0 时按插入顺序 FIFO 淘汰）。
   */
  const upsertTab = (
    tabs: OpenPanelTab[],
    key: string,
    callId: string,
    opts: { focus: boolean; allowCreate: boolean; maxTabs: number; activeKey: string | null }
  ): boolean => {
    const existingIdx = tabs.findIndex((item) => item.key === key)
    if (existingIdx >= 0) {
      const prev = tabs[existingIdx]!
      const nextSeq = opts.focus ? nextUseSeq() : prev.lastUsedSeq
      if (prev.callId === callId && prev.lastUsedSeq === nextSeq) return false
      tabs[existingIdx] = { key, callId, lastUsedSeq: nextSeq }
      return true
    }
    if (!opts.allowCreate) return false

    // maxTabs === 1 且不允许抢焦点时，保留当前激活标签而不突破上限
    if (
      !opts.focus &&
      tabs.length >= opts.maxTabs &&
      opts.activeKey !== null &&
      tabs.every((item) => item.key === opts.activeKey)
    ) {
      return false
    }

    tabs.push({ key, callId, lastUsedSeq: opts.focus ? nextUseSeq() : 0 })
    evictOverflow(tabs, opts.maxTabs, key, opts.focus ? key : opts.activeKey)
    return true
  }

  watch(panelRecords, (records) => {
    const map = toValue(options.toolMap)
    const policy = toValue(options.panelPolicy)
    const maxTabs = resolveMaxTabs(policy?.maxTabs)
    const maxAutoFocus = resolveMaxAutoFocus(policy?.maxAutoFocusPerTurn)
    const byId = panelCallMap.value

    const presentCallIds = new Set<string>()
    const presentMessageIds = new Set<string>()
    for (const record of records) {
      presentCallIds.add(record.call.id)
      presentMessageIds.add(record.messageId)
    }

    const tabs = openTabs.value.filter((tab) => byId.has(tab.callId))
    let tabsChanged = tabs.length !== openTabs.value.length
    let nextActiveKey = activeTabKey.value

    for (const id of knownCallStatuses.keys()) {
      if (!presentCallIds.has(id)) knownCallStatuses.delete(id)
    }
    for (const id of liveMessageIds) {
      if (!presentMessageIds.has(id)) liveMessageIds.delete(id)
    }
    for (const id of autoFocusCounts.keys()) {
      if (!presentMessageIds.has(id)) autoFocusCounts.delete(id)
    }

    for (const record of records) {
      const { call, callStatus, messageId, messageStatus } = record
      const prevStatus = knownCallStatuses.get(call.id)
      knownCallStatuses.set(call.id, callStatus)

      const isNewCall = prevStatus === undefined
      const becameSuccess = callStatus === 'success' && prevStatus !== 'success'
      const wasActive = prevStatus !== undefined && !isSettledStatus(prevStatus)

      const isLive = messageStatus === 'streaming' || liveMessageIds.has(messageId) || wasActive
      if (!isLive) continue
      liveMessageIds.add(messageId)

      // 已终态且无状态跳变的调用跳过 spec 解析，避免无关更新触发重复 JSON.parse
      if (!isNewCall && !becameSuccess && !wasActive) continue

      const spec = resolveTabSpec(call, resolveToolMeta(call, map), policy)
      if (wasActive || becameSuccess) {
        const migrated = migrateTabKey(tabs, call.id, spec.key, nextActiveKey)
        if (migrated.changed) {
          tabsChanged = true
          nextActiveKey = migrated.activeKey
        }
      }

      const isManual = spec.autoOpen === 'manual'
      const shouldTrigger = spec.autoOpen === 'call' ? isNewCall : becameSuccess
      if (!shouldTrigger) continue

      const isAlreadyActive = nextActiveKey === spec.key
      const usedFocus = autoFocusCounts.get(messageId) ?? 0
      const focus = isAlreadyActive || (!isManual && usedFocus < maxAutoFocus)

      const changed = upsertTab(tabs, spec.key, call.id, {
        focus,
        allowCreate: !isManual,
        maxTabs,
        activeKey: nextActiveKey
      })
      if (!changed) continue

      tabsChanged = true
      if (focus) {
        nextActiveKey = spec.key
        if (!isAlreadyActive) {
          autoFocusCounts.set(messageId, usedFocus + 1)
        }
      }
    }

    if (nextActiveKey && !tabs.some((item) => item.key === nextActiveKey)) {
      nextActiveKey = last(tabs)?.key ?? null
    }
    if (tabsChanged) openTabs.value = tabs
    if (nextActiveKey !== activeTabKey.value) activeTabKey.value = nextActiveKey
  })

  const openPanel = (toolCallId: string) => {
    const call = panelCallMap.value.get(toolCallId)
    if (!call) return
    const map = toValue(options.toolMap)
    const policy = toValue(options.panelPolicy)
    const spec = resolveTabSpec(call, resolveToolMeta(call, map), policy)
    const tabs = openTabs.value.slice()
    const changed = upsertTab(tabs, spec.key, call.id, {
      focus: true,
      allowCreate: true,
      maxTabs: resolveMaxTabs(policy?.maxTabs),
      activeKey: activeTabKey.value
    })
    if (changed) openTabs.value = tabs
    activeTabKey.value = spec.key
  }

  const selectTab = (tabKey: string) => {
    const tab = openTabs.value.find((item) => item.key === tabKey)
    if (!tab) return
    tab.lastUsedSeq = nextUseSeq()
    activeTabKey.value = tabKey
  }

  const closeTab = (tabKey: string) => {
    const current = openTabs.value
    const idx = current.findIndex((item) => item.key === tabKey)
    if (idx === -1) return

    const nextTabs = current.slice()
    nextTabs.splice(idx, 1)
    openTabs.value = nextTabs

    if (activeTabKey.value === tabKey) {
      const next = nextTabs[idx] ?? nextTabs[idx - 1]
      if (next) next.lastUsedSeq = nextUseSeq()
      activeTabKey.value = next?.key ?? null
    }
  }

  const closePanel = () => {
    activeTabKey.value = null
  }

  return {
    panelCalls,
    openPanelCalls,
    panelTabs,
    activeTabKey,
    activePanelCallId,
    activePanelCall,
    panelOpen,
    openPanel,
    selectTab,
    closeTab,
    closePanel
  }
}
