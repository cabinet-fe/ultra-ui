import { computed, inject, toValue, type Component, type MaybeRefOrGetter } from 'vue'

import { CALL_TOOL_NAME, SEARCH_TOOLS_NAME } from '../../chat/deferred-tools'
import { parseToolArgs, parseToolResult } from '../../chat/message-helpers'
import type { ChatTool, ChatToolCall, ChatToolMeta } from '../../chat/types'
import { AiChatDIKey, type AiChatContext } from './di'
import { isSummarizedInHeader, summarizeArguments } from './tool-format'
import { FALLBACK_TOOL_ICON, resolveToolIcon } from './tool-icons'

/** 按 name 索引的工具定义或渲染元信息映射 */
export type ToolsMap = Record<string, ChatTool | ChatToolMeta | undefined>

/** 将数组或映射形态的 tools 归一化为按 name 索引的对象映射 */
export function normalizeToolsMap(
  tools?: (ChatTool | ChatToolMeta)[] | ToolsMap
): ToolsMap | undefined {
  if (!tools) return undefined
  if (!Array.isArray(tools)) return tools
  const map: ToolsMap = {}
  for (const item of tools) {
    map[item.name] = item
  }
  return map
}

/** 解析工具调用对应的工具元信息；遇到 `call_tool` 元工具时自动解包到目标延迟工具 */
export function resolveToolMeta(
  call: ChatToolCall | undefined,
  tools?: ToolsMap
): ChatTool | ChatToolMeta | undefined {
  if (!call || !tools) return undefined
  if (call.name === CALL_TOOL_NAME) {
    const payload = parseToolArgs<{ name?: unknown }>(call.arguments)
    if (typeof payload?.name === 'string' && tools[payload.name]) {
      return tools[payload.name]
    }
  }
  return tools[call.name]
}

/** 解析工具调用的实际业务名（`call_tool` 自动解包目标工具名） */
export function resolveToolCallName(call: ChatToolCall): string {
  if (call.name === CALL_TOOL_NAME) {
    const payload = parseToolArgs<{ name?: unknown }>(call.arguments)
    if (typeof payload?.name === 'string' && payload.name) return payload.name
  }
  return call.name
}

/** 内置元工具默认中文展示名（未注册进 UI toolMap 时兜底） */
const META_TOOL_LABELS: Record<string, string> = {
  [SEARCH_TOOLS_NAME]: '查询工具',
  [CALL_TOOL_NAME]: '调用工具'
}

/** 解析工具调用的展示标题：目标工具 label > 元工具默认中文名 > 目标工具名 */
export function resolveToolLabel(
  call: ChatToolCall | undefined,
  tool?: ChatTool | ChatToolMeta
): string {
  if (!call) return ''
  if (tool?.label) return tool.label
  const targetName = resolveToolCallName(call)
  return META_TOOL_LABELS[targetName] ?? targetName
}

/** 解析工具调用的入参对象（JSON 不完整时为 undefined；`call_tool` 自动解包目标 arguments） */
export function parseToolCallArgs(
  call: ChatToolCall | undefined
): Record<string, unknown> | undefined {
  const raw = parseToolArgs<Record<string, unknown>>(call?.arguments)
  if (call?.name === CALL_TOOL_NAME && raw && typeof raw.name === 'string') {
    return raw.arguments && typeof raw.arguments === 'object' && !Array.isArray(raw.arguments)
      ? (raw.arguments as Record<string, unknown>)
      : undefined
  }
  return raw
}

/** 解析面板工具的展示标题：panelTitle（函数或字符串）> label > 元工具默认名 > name */
export function resolveToolPanelTitle(
  call: ChatToolCall | undefined,
  tool?: ChatTool | ChatToolMeta,
  parsedArgs?: Record<string, unknown>,
  parsedResult?: unknown
): string {
  if (!call) return ''
  const pt = tool?.panelTitle
  if (typeof pt === 'function') {
    const args = parsedArgs !== undefined ? parsedArgs : parseToolCallArgs(call)
    const result = parsedResult !== undefined ? parsedResult : parseToolResult(call.result)
    return pt(args, call, result)
  }
  return (typeof pt === 'string' ? pt : undefined) ?? resolveToolLabel(call, tool)
}

/** 头部状态点配色：状态 → status class */
const STATUS_CLASS: Record<string, string> = {
  streaming: 'is-active',
  pending: 'is-active',
  running: 'is-active',
  'awaiting-confirm': 'is-warning',
  success: 'is-success',
  error: 'is-danger',
  rejected: 'is-danger'
}

/** 状态点 class（工具卡片 / 步骤行 / 侧面板头部共用） */
export function toolStatusClass(status: ChatToolCall['status']): string {
  return STATUS_CLASS[status] ?? ''
}

/** 终态判定（成功/失败/拒绝）：卡片折叠策略与耗时定格共用 */
export const isSettledStatus = (status: ChatToolCall['status']) =>
  status === 'success' || status === 'error' || status === 'rejected'

/** 活跃判定（streaming / pending / running） */
export const isActiveStatus = (status: ChatToolCall['status']) =>
  status === 'streaming' || status === 'pending' || status === 'running'

/** 头部图标：meta.icon > 显式/宿主覆盖 > matcher > 内置词元规则 > 兜底 */
export function resolveToolHeaderIcon(
  call: ChatToolCall,
  tool: ChatTool | ChatToolMeta | undefined,
  toolIcons?: Record<string, Component>,
  di?: AiChatContext,
  toolIconMatcher?: (name: string) => Component | undefined
): Component {
  return (
    tool?.icon ??
    resolveToolIcon(
      resolveToolCallName(call),
      toolIcons ?? di?.toolIcons?.value,
      toolIconMatcher ?? di?.toolIconMatcher?.value
    )
  )
}

export interface UseToolCallBriefOptions {
  tool?: MaybeRefOrGetter<ChatTool | ChatToolMeta | undefined>
  tools?: MaybeRefOrGetter<(ChatTool | ChatToolMeta)[] | ToolsMap | undefined>
  toolIcons?: MaybeRefOrGetter<Record<string, Component> | undefined>
  toolIconMatcher?: MaybeRefOrGetter<((name: string) => Component | undefined) | undefined>
}

/**
 * 工具调用头部摘要与强类型参数/结果的共用视图模型：工具卡片、步骤行与侧边面板共用。
 */
export function useToolCallBrief(
  call: MaybeRefOrGetter<ChatToolCall | undefined>,
  options?: UseToolCallBriefOptions
) {
  const di = inject(AiChatDIKey, undefined)

  const current = computed(() => toValue(call))
  const toolsMap = computed(() => normalizeToolsMap(toValue(options?.tools)))

  /** 当前调用对应的工具定义或渲染元信息（显式 tool > 显式 tools > DI tools） */
  const tool = computed(() => {
    const c = current.value
    if (!c) return undefined
    return (
      toValue(options?.tool) ??
      resolveToolMeta(c, toolsMap.value) ??
      resolveToolMeta(c, di?.tools?.value)
    )
  })

  const resolvedToolIcons = computed(() => toValue(options?.toolIcons) ?? di?.toolIcons?.value)
  const resolvedMatcher = computed(
    () => toValue(options?.toolIconMatcher) ?? di?.toolIconMatcher?.value
  )

  /** 进行中（streaming/pending/running）：工具名带扫光效果 */
  const isActive = computed(() => {
    const status = current.value?.status
    return status ? isActiveStatus(status) : false
  })

  const statusClass = computed(() => {
    const status = current.value?.status
    return status ? toolStatusClass(status) : ''
  })

  /** 头部图标 */
  const headerIcon = computed(() => {
    const c = current.value
    return c
      ? resolveToolHeaderIcon(c, tool.value, resolvedToolIcons.value, di, resolvedMatcher.value)
      : FALLBACK_TOOL_ICON
  })

  /** 头部标题：工具显示名，缺省取元工具中文名或工具名 */
  const toolTitle = computed(() => resolveToolLabel(current.value, tool.value))

  /** 已解析参数（JSON 不完整时为 undefined，不抛错；`call_tool` 自动解包 arguments） */
  const parsedArgs = computed(() => parseToolCallArgs(current.value))

  /** 已解析结果（JSON 解析成功返回对象，否则原样字符串） */
  const parsedResult = computed(() => parseToolResult(current.value?.result))

  /** 折叠态摘要：优先 tool.summarize，其次通用参数摘要 */
  const summary = computed(() => {
    const c = current.value
    if (!c) return ''
    if (tool.value?.summarize) {
      const custom = tool.value.summarize(parsedArgs.value, c)
      if (custom) return custom
    }
    return summarizeArguments(parsedArgs.value ?? c.arguments)
  })

  return { tool, isActive, statusClass, headerIcon, toolTitle, parsedArgs, parsedResult, summary }
}

/** 展开态 body 是否有内容：自定义渲染 / 参数未被头部摘要覆盖 / 非空结果 / 有视图 */
export function cardHasBody(
  call: ChatToolCall,
  tool: ChatTool | ChatToolMeta | undefined,
  options?: { hasCustomSlot?: boolean; di?: AiChatContext; parsedArgs?: unknown }
): boolean {
  const customSlot = options?.hasCustomSlot ?? !!options?.di?.slots?.[`tool-${call.name}`]
  const customInCard = tool?.renderTo !== 'reply' && !!(tool?.render || customSlot)
  if (tool?.renderTo === 'panel' || customInCard) return true
  const argsInput = options?.parsedArgs !== undefined ? options.parsedArgs : call.arguments
  if (call.arguments && !isSummarizedInHeader(argsInput)) return true
  const resultRaw = call.error ?? call.result
  if (resultRaw != null && resultRaw.trim() !== '') return true
  return call.view != null
}

/**
 * 进行中的工具调用是否需要用户交互/展示（工具卡片 / 步骤行列表的自动展开条件）
 */
export function toolNeedsInteraction(
  call: ChatToolCall,
  options?: {
    tool?: ChatTool | ChatToolMeta
    hasCustomSlot?: boolean
    di?: AiChatContext
    expandOnConfirm?: boolean
    parsedArgs?: unknown
  }
): boolean {
  const tool = options?.tool ?? resolveToolMeta(call, options?.di?.tools?.value)
  const customSlot = options?.hasCustomSlot ?? !!options?.di?.slots?.[`tool-${call.name}`]
  if (call.status === 'awaiting-confirm') {
    if (options?.expandOnConfirm) return true
    return cardHasBody(call, tool, {
      hasCustomSlot: customSlot,
      di: options?.di,
      parsedArgs: options?.parsedArgs
    })
  }
  if (!isActiveStatus(call.status)) return false
  const external = tool?.renderTo === 'panel' || tool?.renderTo === 'reply'
  return !external && !!(tool?.render || customSlot)
}
