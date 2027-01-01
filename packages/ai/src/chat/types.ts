import type { Component } from 'vue'

import type { AskQuestionItem } from '../tools/ask-question/types'

/** 工具调用生命周期状态 */
export type ChatToolCallStatus =
  | 'streaming'
  | 'pending'
  | 'awaiting-confirm'
  | 'running'
  | 'success'
  | 'error'
  | 'rejected'

/** 助手消息生命周期状态 */
export type ChatMessageStatus = 'streaming' | 'done' | 'error' | 'aborted'

/** 工具渲染目标位置 */
export type ChatToolRenderTarget = 'inline' | 'reply' | 'panel'

/** 侧边面板工具自动打开时机：'call' 调用即开 | 'success' 成功后开 | 'manual' 仅手动点击 */
export type ChatToolPanelAutoOpen = 'call' | 'success' | 'manual'

export interface ChatAttachment {
  /** 附件唯一标识（可选） */
  id?: string
  name: string
  mimeType: string
  /** 字节大小 */
  size: number
  /** base64 data URL（图片附件必有；非图片附件为空串） */
  dataUrl: string
  /** 本地预览 URL（如 Object URL，可选） */
  previewUrl?: string
  /** 非图片文本附件在本地提取的文本内容 */
  textContent?: string
}

/**
 * 自定义本地文件转附件解析器：
 * 返回 ChatAttachment 接管该文件（跳过默认文本/图片读取）；返回 null/undefined 回退默认逻辑。
 */
export type ChatAttachmentResolver = (
  file: File
) => ChatAttachment | null | undefined | Promise<ChatAttachment | null | undefined>

export interface ChatToolCall {
  /** 调用 id（由模型生成） */
  id: string
  name: string
  /** 模型输出的原始 JSON 参数串 */
  arguments: string
  status: ChatToolCallStatus
  /** 序列化后的工具执行结果 */
  result?: string
  error?: string
  /** 服务端下发的展示视图原文（session 模式可选） */
  view?: unknown
  /** 开始时间戳（ms） */
  startedAt?: number
  /** 执行耗时（ms） */
  durationMs?: number
  /** 成功结果在后续用户轮次发往模型时替换为精简占位提示（UI 仍保留完整 result） */
  omitFromHistory?: boolean
}

/** 助手消息中的文本片段 */
export interface ChatTextPart {
  type: 'text'
  id: string
  text: string
}

/** 助手消息中的思考过程片段 */
export interface ChatReasoningPart {
  type: 'reasoning'
  id: string
  text: string
  /** 是否仍在流式输出中 */
  streaming?: boolean
  /** 思考开始时间戳（ms） */
  startedAt?: number
  /** 思考耗时（ms） */
  durationMs?: number
}

/** 助手消息中的工具调用片段 */
export interface ChatToolPart {
  type: 'tool'
  id: string
  toolCall: ChatToolCall
}

/** 助手消息中的自定义扩展片段 */
export interface ChatCustomPart {
  type: 'custom'
  id: string
  kind: string
  data: unknown
}

/** 助手消息的有序内容片段判别联合 */
export type ChatMessagePart = ChatTextPart | ChatReasoningPart | ChatToolPart | ChatCustomPart

/** 用户消息 */
export interface ChatUserMessage {
  id: string
  role: 'user'
  /** markdown / 纯文本内容 */
  content: string
  /** 用户消息携带的附件 */
  attachments?: ChatAttachment[]
  /** 创建时间戳（ms） */
  createdAt?: number
  /** 扩展元数据 */
  metadata?: Record<string, unknown>
}

/** 助手消息（一轮对话可跨多轮工具调用，按时间线顺序累积 parts） */
export interface ChatAssistantMessage {
  id: string
  role: 'assistant'
  /** 有序内容片段（思考 / 正文 / 工具调用 / 自定义） */
  parts: ChatMessagePart[]
  /** 消息状态 */
  status: ChatMessageStatus
  /** 请求或轮次级错误信息 */
  error?: string
  /** 创建时间戳（ms） */
  createdAt?: number
  /** 本轮总耗时（ms） */
  durationMs?: number
  /** 扩展元数据 */
  metadata?: Record<string, unknown>
}

/** 会话消息判别联合（不再包含独立的 role: 'tool' 消息） */
export type ChatMessage = ChatUserMessage | ChatAssistantMessage

/** 队列中的待发送消息（会话进行中提交的消息按序排队） */
export interface ChatQueuedMessage {
  id: string
  content: string
  attachments?: ChatAttachment[]
}

/** 审批类交互载荷 */
export interface ChatApprovalPayload {
  approvalId: string
  toolName: string
  callId?: string
  reason?: string
}

/** 提问类交互载荷 */
export interface ChatQuestionPayload {
  questions: AskQuestionItem[]
  callId?: string
}

/** 审批交互项 */
export interface ChatApprovalInteraction {
  id: string
  kind: 'approval'
  callId?: string
  payload: ChatApprovalPayload
}

/** 提问交互项 */
export interface ChatQuestionInteraction {
  id: string
  kind: 'question'
  callId?: string
  payload: ChatQuestionPayload
}

/** 自定义交互项 */
export interface ChatCustomInteraction {
  id: string
  kind: 'custom'
  callId?: string
  customKind: string
  payload: unknown
}

/** 统一 Human-in-the-Loop 交互请求（客户端与 Session 同构） */
export type ChatInteraction =
  | ChatApprovalInteraction
  | ChatQuestionInteraction
  | ChatCustomInteraction

/** 交互请求入参（id 缺省时自动生成） */
export type ChatInteractionRequest =
  | { id?: string; kind: 'approval'; callId?: string; payload: ChatApprovalPayload }
  | { id?: string; kind: 'question'; callId?: string; payload: ChatQuestionPayload }
  | { id?: string; kind: 'custom'; callId?: string; customKind: string; payload: unknown }

/** 交互响应结果 */
export interface ChatInteractionResolution<TResult = unknown> {
  ok: boolean
  value?: TResult
}

/** 工具执行上下文 */
export interface ChatToolContext {
  toolCall: ChatToolCall
  /** 中断信号（用户点击停止时触发） */
  signal: AbortSignal
  /** 挂起请求用户交互（审批 / 提问 / 自定义），直至用户响应或中断 */
  requestInteraction<TResult = unknown>(
    req: ChatInteractionRequest
  ): Promise<ChatInteractionResolution<TResult>>
}

/** 自定义工具渲染组件接收的 props */
export interface ChatToolRenderProps<A = Record<string, unknown>, R = unknown> {
  toolCall: ChatToolCall
  /** 解析后的工具参数（流式未闭合或非法 JSON 时为 undefined） */
  args: A | undefined
  /** 解析后的工具结果（JSON 解析成功返回对象/值，否则原样字符串） */
  result: R | undefined
}

/**
 * 工具渲染元信息（服务端 Session 模式或仅定制展示时使用）。
 * 不含 execute / description / parameters / needsConfirm / parallel / terminal。
 */
export interface ChatToolMeta<A = any, R = any> {
  /** 工具名（与模型/服务端 toolCall.name 匹配） */
  name: string
  /** 工具图标组件，缺省用内置状态图标 */
  icon?: Component
  /** 工具显示名，缺省取 name */
  label?: string
  /**
   * 自定义工具内容渲染（组件或渲染函数），props 为 ChatToolRenderProps<A, R>。
   * 优先级高于 tool-<name> 插槽。
   */
  render?: Component
  /** 渲染位置，缺省 'inline' */
  renderTo?: ChatToolRenderTarget
  /** 侧边面板默认宽度（px，最小 320），仅 renderTo: 'panel' 时生效 */
  panelWidth?: number
  /**
   * 侧边面板语义标签 key，仅 renderTo: 'panel' 时生效。
   * 同 key 调用会复用同一标签页原地刷新；多个工具返回相同 key 可共享同一标签。
   * 返回 undefined 或空串时回退到 panelPolicy.tabMode。
   */
  panelKey?:
    | string
    | ((args: A | undefined, toolCall: ChatToolCall, result: R | undefined) => string | undefined)
  /** 侧边面板自动打开时机，仅 renderTo: 'panel' 时生效；缺省走 panelPolicy.defaultAutoOpen */
  panelAutoOpen?: ChatToolPanelAutoOpen
  /** 侧边面板标题，仅 renderTo: 'panel' 时生效；缺省取 label ?? name */
  panelTitle?: string | ((args: A | undefined, toolCall: ChatToolCall, result?: R) => string)
  /** 工具折叠头右侧的一句话摘要生成器 */
  summarize?: (args: A | undefined, toolCall: ChatToolCall) => string
  /** 执行完成后是否自动折叠 */
  autoCollapse?: boolean
  /** 类型占位（保留 R 泛型推断） */
  readonly __resultType?: R
}

/** 客户端可执行工具定义 */
export interface ChatTool<A = any, R = any> extends ChatToolMeta<A, R> {
  description: string
  /** 参数 JSON Schema（原样传给模型） */
  parameters: Record<string, unknown>
  /** 执行前是否需要用户审批确认 */
  needsConfirm?: boolean
  /** 是否允许与相邻 parallel 工具并行执行 */
  parallel?: boolean
  /**
   * 终结工具：执行成功后对话即结束，结果不再回灌模型生成额外文字（工具 UI 即最终答复）。
   * 执行失败 / 被拒绝时错误照常回灌模型。
   */
  terminal?: boolean
  /**
   * 延迟加载工具：不放进请求体顶层 `tools` 数组（避免撑爆上下文和破坏前缀缓存）。
   * 存在任意 `defer: true` 工具时，`useChat` 自动暴露 `search_tools` 与 `call_tool` 两个固定元工具，
   * 模型按需检索 schema 后经 `call_tool` 转发执行。
   */
  defer?: boolean
  /**
   * 历史省略工具：当轮工具循环内照常向模型回灌完整结果，UI 也照常保留完整 `result`；
   * 但在后续用户轮次发往模型的历史消息中，其成功结果会被替换为精简占位提示，
   * 避免大体积工具输出（如数据查询、Excel 预览/分析）撑爆上下文。
   */
  omitFromHistory?: boolean
  /** 工具实现，返回值（或 Promise 返回值）会被序列化后回灌给模型 */
  execute: (args: A, ctx: ChatToolContext) => R | Promise<R>
}

/** 定义强类型可执行工具的工厂辅助函数 */
export function defineTool<A = Record<string, unknown>, R = unknown>(
  tool: ChatTool<A, R>
): ChatTool<A, R> {
  return tool
}

/** 定义强类型工具渲染元信息的工厂辅助函数 */
export function defineToolMeta<A = Record<string, unknown>, R = unknown>(
  meta: ChatToolMeta<A, R>
): ChatToolMeta<A, R> {
  return meta
}

/** 服务端下发的作业条项 */
export interface ChatJob {
  /** 稳定 id */
  id: string
  /** 作业类型（用于图标映射） */
  kind: string
  label: string
  /** 至少区分进行中与终态 */
  status: 'running' | 'done' | 'error'
}

export interface ChatTransportRequest {
  /** 完整消息历史（内部模型，transport 自行转换为 wire 格式） */
  messages: ChatMessage[]
  systemPrompt?: string
  tools?: ChatTool[]
  /** 选中的模型 id（内置 OpenAI transport 按此路由 Provider） */
  model?: string
  /** 选中的推理等级（不透明字符串，由 Provider.applyReasoning 写入请求体） */
  reasoningLevel?: string
  signal: AbortSignal
}

/**
 * 一次模型请求的 token 用量。
 * 仅包含接口实际返回的字段；缓存类数字缺省为 undefined，不补 0。
 */
export interface ChatTokenUsage {
  promptTokens: number
  completionTokens: number
  totalTokens: number
  /**
   * 缓存命中。
   * 来源：`prompt_tokens_details.cached_tokens` / `prompt_cache_hit_tokens` /
   * `cache_read_input_tokens` / `cached_tokens`。
   */
  cacheHitTokens?: number
  /**
   * 缓存未命中。
   * 来源：`prompt_cache_miss_tokens`；若无该字段但有命中与 prompt，则为 prompt − 命中。
   */
  cacheMissTokens?: number
  /** 写入缓存（Anthropic 风格 `cache_creation_input_tokens`），有才有 */
  cacheCreationTokens?: number
}

export interface ChatTransportHandlers {
  onTextDelta(delta: string): void
  onReasoningDelta?(delta: string): void
  /** 工具调用参数流式增量分片 */
  onToolCallDelta?(delta: { id: string; name?: string; argumentsDelta: string }): void
  /**
   * 一次完整的工具调用。
   * 流式参数片段由 transport 内部累积，参数完整后才通过该回调抛出。
   */
  onToolCall?(call: { id: string; name: string; arguments: string }): void
  /**
   * 本次请求的 token 用量（流式末包或非流式 usage）。
   * 接口未返回 usage 时不要调用，不要填 0 充数。
   */
  onUsage?(usage: ChatTokenUsage): void
  onError?(error: Error): void
}

/**
 * 对话传输层抽象。组件不关心具体的 LLM 协议，
 * 可传入内置的 createOpenAITransport()，也可自行实现接入任意后端。
 */
export type ChatTransport = (
  request: ChatTransportRequest,
  handlers: ChatTransportHandlers
) => Promise<void> | void
