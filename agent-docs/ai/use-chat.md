---
title: useChat 无头对话状态机与传输层
description: '@veltra/ai/chat 纯无头对话核心：零 UI 依赖的 useChat(options) 状态机、有序 parts 消息与工具辅助函数、createOpenAITransport（Responses 优先、指数退避重试与 onRequest 钩子）、自定义 ChatTransport（支持流式工具参数增量）与 createServerTransport 服务端会话。'
aliases: [use-chat, '@veltra/ai/chat', 对话状态机, Chat Hook, AI 对话 Hook]
keywords:
  [
    UseChatOptions,
    UseChatReturn,
    createOpenAITransport,
    createServerTransport,
    toWireMessages,
    defineTool,
    defineToolMeta,
    ChatMessagePart,
    ChatInteraction,
    pendingInteractions,
    respondInteraction,
    onToolCallDelta,
    parallel,
    builtinTools,
    editAndResend,
    getMessageText,
    getMessageToolCalls,
    parseToolArgs,
    foldSessionEvent,
    OpenAIRetryOptions
  ]
---

# useChat 无头对话状态机与传输层

`@veltra/ai/chat`（同时由 `@veltra/ai` 主入口再导出）提供零 UI 与零样式依赖的无头对话核心：状态机 `useChat(options)`、有序 `parts` 消息辅助函数、强类型工具工厂 `defineTool` / `defineToolMeta`，以及三种互斥传输层形态（`createOpenAITransport`、自定义函数 `ChatTransport`、服务端会话 `createServerTransport(adapter)`）。

## 快速上手

自绘 UI 或非组件场景直接从 `@veltra/ai/chat` 导入，不引入任何组件与 CSS：

```vue
<script setup lang="ts">
import { useChat, createOpenAITransport, getMessageText } from '@veltra/ai/chat'
import { ref } from 'vue'

// 指向服务端代理；API Key 只保留在服务端
const transport = createOpenAITransport({
  providers: [{ id: 'proxy', endpoint: 'https://<你的代理地址>/v1', models: [{ id: '<模型id>' }] }]
})

const chat = useChat({
  transport,
  systemPrompt: '你是业务助手',
  onError: (err) => console.error(err.message)
})

const input = ref('')
const submit = () => {
  chat.send(input.value) // 空内容为空操作；生成中自动进入待发送队列
  input.value = ''
}
</script>

<template>
  <div>
    <div v-for="msg in chat.messages.value" :key="msg.id">
      <b>{{ msg.role }}</b>：{{ getMessageText(msg) }}
    </div>
    <input v-model="input" @keydown.enter="submit" />
    <button v-if="chat.running.value" type="button" @click="chat.abort()">停止</button>
  </div>
</template>
```

## API 签名

```ts
import type { AskQuestionItem, ChatModelOption, ChatProvider } from '@veltra/ai'
import type { AiMessage } from '@veltra/utils'
import type { Component, ComputedRef, MaybeRefOrGetter, Ref } from 'vue'

/** 消息模型（不再包含独立 role: 'tool' 消息） */
export type ChatMessageStatus = 'streaming' | 'done' | 'error' | 'aborted'
export type ChatToolCallStatus =
  | 'streaming'
  | 'pending'
  | 'awaiting-confirm'
  | 'running'
  | 'success'
  | 'error'
  | 'rejected'

export interface ChatAttachment {
  id?: string
  name: string
  mimeType: string
  size: number
  dataUrl: string
  previewUrl?: string
  textContent?: string
}

export interface ChatToolCall {
  id: string
  name: string
  arguments: string
  status: ChatToolCallStatus
  result?: string
  error?: string
  view?: unknown
  startedAt?: number
  durationMs?: number
}

export interface ChatTextPart {
  type: 'text'
  id: string
  text: string
}
export interface ChatReasoningPart {
  type: 'reasoning'
  id: string
  text: string
  streaming?: boolean
  startedAt?: number
  durationMs?: number
}
export interface ChatToolPart {
  type: 'tool'
  id: string
  toolCall: ChatToolCall
}
export interface ChatCustomPart {
  type: 'custom'
  id: string
  kind: string
  data: unknown
}
export type ChatMessagePart = ChatTextPart | ChatReasoningPart | ChatToolPart | ChatCustomPart

export interface ChatUserMessage {
  id: string
  role: 'user'
  content: string
  attachments?: ChatAttachment[]
  createdAt?: number
  metadata?: Record<string, unknown>
}

export interface ChatAssistantMessage {
  id: string
  role: 'assistant'
  parts: ChatMessagePart[]
  status: ChatMessageStatus
  error?: string
  createdAt?: number
  durationMs?: number
  metadata?: Record<string, unknown>
}

export type ChatMessage = ChatUserMessage | ChatAssistantMessage

/** 统一 Human-in-the-Loop 交互协议（客户端与 Session 同构） */
export interface ChatApprovalPayload {
  approvalId: string
  toolName: string
  callId?: string
  reason?: string
}
export interface ChatQuestionPayload {
  questions: AskQuestionItem[]
  callId?: string
}

export interface ChatApprovalInteraction {
  id: string
  kind: 'approval'
  callId?: string
  payload: ChatApprovalPayload
}
export interface ChatQuestionInteraction {
  id: string
  kind: 'question'
  callId?: string
  payload: ChatQuestionPayload
}
export interface ChatCustomInteraction {
  id: string
  kind: 'custom'
  callId?: string
  customKind: string
  payload: unknown
}
export type ChatInteraction =
  | ChatApprovalInteraction
  | ChatQuestionInteraction
  | ChatCustomInteraction

export type ChatInteractionRequest =
  | { id?: string; kind: 'approval'; callId?: string; payload: ChatApprovalPayload }
  | { id?: string; kind: 'question'; callId?: string; payload: ChatQuestionPayload }
  | { id?: string; kind: 'custom'; callId?: string; customKind: string; payload: unknown }

export interface ChatInteractionResolution<TResult = unknown> {
  ok: boolean
  value?: TResult
}

export interface ChatToolContext {
  toolCall: ChatToolCall
  signal: AbortSignal
  requestInteraction<TResult = unknown>(
    req: ChatInteractionRequest
  ): Promise<ChatInteractionResolution<TResult>>
}

export type ChatToolPanelAutoOpen = 'call' | 'success' | 'manual'

export interface ChatToolMeta<A = any, R = any> {
  name: string
  icon?: Component
  label?: string
  render?: Component
  renderTo?: 'inline' | 'reply' | 'panel'
  panelWidth?: number
  panelKey?:
    | string
    | ((args: A | undefined, toolCall: ChatToolCall, result: R | undefined) => string | undefined)
  panelAutoOpen?: ChatToolPanelAutoOpen
  panelTitle?: string | ((args: A | undefined, toolCall: ChatToolCall, result?: R) => string)
  summarize?: (args: A | undefined, toolCall: ChatToolCall) => string
  autoCollapse?: boolean
  readonly __resultType?: R
}

export interface ChatTool<A = any, R = any> extends ChatToolMeta<A, R> {
  description: string
  parameters: Record<string, unknown>
  needsConfirm?: boolean
  /** 允许与相邻 parallel: true 工具并行执行 */
  parallel?: boolean
  terminal?: boolean
  execute: (args: A, ctx: ChatToolContext) => R | Promise<R>
}

export function defineTool<A = Record<string, unknown>, R = unknown>(
  tool: ChatTool<A, R>
): ChatTool<A, R>
export function defineToolMeta<A = Record<string, unknown>, R = unknown>(
  meta: ChatToolMeta<A, R>
): ChatToolMeta<A, R>

/** useChat 配置与返回值 */
export interface UseChatOptions {
  transport: MaybeRefOrGetter<ChatTransport | ChatSessionTransport | undefined>
  tools?: MaybeRefOrGetter<(ChatTool | ChatToolMeta)[] | undefined>
  /** 可选内置工具（同名优先于 tools；useChat 自身零 UI 依赖，不默认注入） */
  builtinTools?: MaybeRefOrGetter<ChatTool[] | undefined>
  systemPrompt?: MaybeRefOrGetter<string | undefined>
  /** 默认 10 */
  maxToolRounds?: MaybeRefOrGetter<number | undefined>
  /** 传可写 Ref 双向绑定；传只读 Ref / getter / 数组则初始化并单向同步 */
  messages?: Ref<ChatMessage[]> | MaybeRefOrGetter<ChatMessage[] | undefined>
  /** 未传时自动回落至 transport.models */
  models?: MaybeRefOrGetter<ChatModelOption[] | undefined>
  model?: Ref<string | undefined> | MaybeRefOrGetter<string | undefined>
  reasoningLevel?: Ref<string | undefined> | MaybeRefOrGetter<string | undefined>
  onSend?: (message: ChatUserMessage) => void
  onFinish?: (message: ChatAssistantMessage) => void
  onError?: (error: Error) => void
  onToolCall?: (toolCall: ChatToolCall) => void
}

export interface UseChatReturn {
  messages: Ref<ChatMessage[]>
  models: ComputedRef<ChatModelOption[]>
  model: Ref<string | undefined>
  reasoningLevel: Ref<string | undefined>
  running: Ref<boolean>
  error: Ref<Error | null>
  queue: Ref<ChatQueuedMessage[]>
  jobs: Ref<ChatJob[]>
  tokenUsage: Ref<ChatTokenUsage | null>
  lastTurnUsage: Ref<ChatTokenUsage | null>
  lastRequestUsage: Ref<ChatTokenUsage | null>
  projections: Ref<Record<string, unknown>>
  title: Ref<string | null>
  pendingInteractions: Ref<ChatInteraction[]>
  questionCalls: Ref<Record<string, AskQuestionItem[]>>
  send: (content: string, attachments?: ChatAttachment[]) => void
  abort: () => void
  regenerate: (messageId?: string) => void
  editAndResend: (messageId: string, content: string, attachments?: ChatAttachment[]) => void
  clear: () => void
  respondInteraction: (id: string, ok: boolean, value?: unknown) => void
  respondToolCall: (toolCallId: string, approved: boolean) => void
  enqueue: (content: string, attachments?: ChatAttachment[], beforeId?: string) => ChatQueuedMessage
  startQueued: (id: string) => void
  removeQueued: (id: string) => ChatQueuedMessage | undefined
}

export function useChat(options: UseChatOptions): UseChatReturn

/** 函数型传输层与 OpenAI 工厂 */
export interface ChatTransportRequest {
  messages: ChatMessage[]
  systemPrompt?: string
  tools?: ChatTool[]
  model?: string
  reasoningLevel?: string
  signal: AbortSignal
}

export interface ChatTransportHandlers {
  onTextDelta(delta: string): void
  onReasoningDelta?(delta: string): void
  /** 工具调用参数流式增量分片（使工具先进入 streaming 状态） */
  onToolCallDelta?(delta: { id: string; name?: string; argumentsDelta: string }): void
  /** 一次完整工具调用（参数完整后触发，状态置为 pending） */
  onToolCall?(call: { id: string; name: string; arguments: string }): void
  onUsage?(usage: ChatTokenUsage): void
  onError?(error: Error): void
}

export type ChatTransport = (
  request: ChatTransportRequest,
  handlers: ChatTransportHandlers
) => Promise<void> | void

export interface OpenAIRetryOptions {
  /** 最大重试次数，默认 0（仅对 HTTP 429 / 502 / 503 / 504 生效） */
  maxRetries?: number
  /** 初始退避延迟（ms），按 baseDelayMs * 2^attempt 指数增长，默认 500 */
  baseDelayMs?: number
}

export interface OpenAIRequestHookContext {
  url: string
  headers: Record<string, string>
  body: Record<string, unknown>
}

export interface OpenAITransportOptions {
  providers: ChatProvider[]
  headers?: Record<string, string>
  body?: Record<string, unknown>
  retry?: OpenAIRetryOptions
  /** 发起请求前拦截钩子（可原地修改 url / headers / body） */
  onRequest?: (ctx: OpenAIRequestHookContext) => void | Promise<void>
}

export type OpenAITransport = ChatTransport & {
  readonly models: ChatModelOption[]
  readonly defaultModel: string
}

export function createOpenAITransport(options: OpenAITransportOptions): OpenAITransport
export function toWireMessages(messages: readonly ChatMessage[]): AiMessage[]

/** 服务端 Session 传输层与折叠状态 */
export interface ChatFetchHistoryOptions {
  beforeSeq?: number
  afterSeq?: number
}

export type ChatApprovalOutcome = 'approved' | 'rejected' | 'cancelled'

export type ChatSessionEvent =
  | {
      type: 'user/message'
      messageId: string
      seq?: number
      content: string
      attachments?: ChatAttachment[]
      history?: boolean
    }
  | {
      type: 'assistant/chunk'
      messageId: string
      seq?: number
      delta: string
      reasoningDelta?: string
    }
  | {
      type: 'assistant/message'
      messageId: string
      seq?: number
      parts?: ChatMessagePart[]
      content?: string
      reasoning?: string
      toolCalls?: ChatToolCall[]
      history?: boolean
    }
  | {
      type: 'tool/call-delta'
      callId: string
      name?: string
      argumentsDelta: string
      messageId?: string
      seq?: number
    }
  | {
      type: 'tool/call'
      callId: string
      name: string
      arguments: string
      messageId?: string
      seq?: number
      view?: unknown
    }
  | {
      type: 'tool/result'
      callId: string
      status: 'success' | 'error' | 'rejected'
      result?: string
      error?: string
      seq?: number
      view?: unknown
    }
  | {
      type: 'approval/requested'
      approvalId: string
      toolName: string
      callId?: string
      reason?: string
      rpcId: string
    }
  | { type: 'approval/resolved'; approvalId: string; outcome: ChatApprovalOutcome }
  | { type: 'question/requested'; questions: AskQuestionItem[]; rpcId: string; callId?: string }
  | { type: 'question/resolved'; questionRpcId: string; outcome: 'answered' | 'cancelled' }
  | { type: 'queue/snapshot'; items: ChatQueuedMessage[] }
  | { type: 'jobs/snapshot'; jobs: ChatJob[] }
  | { type: 'projection'; key: string; value: unknown; seq: number }
  | { type: 'running'; running: boolean }
  | { type: 'finish' }
  | { type: 'error'; code: string; message: string }

export interface ChatSessionOperations {
  send(content: string, attachments?: ChatAttachment[]): Promise<void>
  cancel(): Promise<void>
  respond(rpcId: string, ok: boolean, value?: unknown): Promise<void>
  fetchHistory(
    options?: ChatFetchHistoryOptions
  ): Promise<{ events: ChatSessionEvent[]; hasMore: boolean }>
  selectModel(provider: string, model: string): Promise<void>
}

export interface ChatSessionTransport extends ChatSessionOperations {
  readonly kind: 'session'
  open(handlers: { onEvent(event: ChatSessionEvent): void; onDisconnect?(): void }): () => void
}

export interface ChatSessionAdapter extends ChatSessionOperations {
  subscribe(handlers: { onEvent(event: ChatSessionEvent): void; onDisconnect?(): void }): () => void
}

export function createServerTransport(adapter: ChatSessionAdapter): ChatSessionTransport
export function isServerTransport(t: unknown): t is ChatSessionTransport

export interface ChatFoldState {
  lastSeq: number | null
  messages: ChatMessage[]
  queue: ChatQueuedMessage[]
  jobs: ChatJob[]
  tokenUsage: ChatTokenUsage | null
  lastRequestUsage: ChatTokenUsage | null
  projections: Record<string, unknown>
  title: string | null
  running: boolean
  pendingInteractions: ChatInteraction[]
  questionCalls: Record<string, AskQuestionItem[]>
  error: { code: string; message: string } | null
}

export function createFoldState(): ChatFoldState
export function foldSessionEvent(state: ChatFoldState, event: ChatSessionEvent): ChatFoldState

/** 消息辅助函数 */
export function uid(): string
export function getMessageText(msg: ChatMessage): string
export function getMessageReasoning(msg: ChatMessage): string
export function getMessageToolCalls(msg: ChatMessage): ChatToolCall[]
export function createUserMessage(content: string, attachments?: ChatAttachment[]): ChatUserMessage
export function createAssistantMessage(
  parts?: ChatMessagePart[],
  status?: ChatMessageStatus
): ChatAssistantMessage
export function parseToolArgs<A = Record<string, unknown>>(raw: string | undefined): A | undefined
export function parseToolResult<R = unknown>(raw: string | undefined): R | undefined
export function isToolAborted(call: ChatToolCall): boolean
export function serializeResult(result: unknown): string
export function addTokenUsage(a: ChatTokenUsage, b: ChatTokenUsage): ChatTokenUsage
export function isToolPart(part: ChatMessagePart): part is ChatToolPart
```

## 参数说明

### UseChatOptions

| 参数                                             | 类型                                                                   | 默认               | 必填 | 约束                                                                                                                     |
| ------------------------------------------------ | ---------------------------------------------------------------------- | ------------------ | :--: | ------------------------------------------------------------------------------------------------------------------------ |
| `transport`                                      | `MaybeRefOrGetter<ChatTransport \| ChatSessionTransport \| undefined>` | —                  |  是  | 函数型传输层可直接传入（内部区分函数参数个数与 `.models` 属性，不会误当作 getter 执行）；动态切换时传 Ref 或 0 参 getter |
| `tools`                                          | `MaybeRefOrGetter<(ChatTool \| ChatToolMeta)[] \| undefined>`          | `undefined`        |  否  | 函数 transport 仅执行含 `execute` 的项；session 忽略 `execute`                                                           |
| `builtinTools`                                   | `MaybeRefOrGetter<ChatTool[] \| undefined>`                            | `undefined`        |  否  | 同名工具优先于 `tools`；`useChat` 自身零 UI 依赖，不会自动注入 `askQuestion`                                             |
| `systemPrompt`                                   | `MaybeRefOrGetter<string \| undefined>`                                | `undefined`        |  否  | 透传给函数型 transport 的 `request.systemPrompt`                                                                         |
| `maxToolRounds`                                  | `MaybeRefOrGetter<number \| undefined>`                                | `10`               |  否  | 仅函数型 transport 生效；达到上限后置助手消息为 `done` 并触发 `onFinish`                                                 |
| `messages`                                       | `Ref<ChatMessage[]> \| MaybeRefOrGetter<ChatMessage[] \| undefined>`   | `[]`               |  否  | 传可写 `Ref` 时直接复用双向绑定；传只读 `Ref`/getter/数组时单向同步                                                      |
| `models`                                         | `MaybeRefOrGetter<ChatModelOption[] \| undefined>`                     | `transport.models` |  否  | 显式非空数组优先，缺省回落读取 `transport.models`                                                                        |
| `model` / `reasoningLevel`                       | `Ref<string \| undefined> \| MaybeRefOrGetter<string \| undefined>`    | 自动校正           |  否  | 传可写 `Ref` 双向绑定；`models` 变化或切模型时自动校正合法值                                                             |
| `onSend` / `onFinish` / `onError` / `onToolCall` | 回调函数                                                               | `undefined`        |  否  | 对应用户发送、轮次自然完成、请求出错与完整工具调用到达                                                                   |

### createOpenAITransport 配置

| 参数                                                | 类型                                                       | 默认                                  | 必填 | 约束                                                                                                                                                                                                   |
| --------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------- | :--: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `providers`                                         | `ChatProvider[]`                                           | —                                     |  是  | 至少 1 个，空数组抛 `Error('[createOpenAITransport] providers 不能为空')`                                                                                                                              |
| `providers[].endpoint`                              | `string`                                                   | —                                     |  是  | 完整 http(s) URL 或相对路径；裸 base URL 探测顺序：`<base>/responses` -> `<base>/chat/completions` -> `<endpoint>`（404/405 回退，命中 2xx 按 Provider 记忆）                                          |
| `providers[].mode`                                  | `'responses' \| 'chat' \| 'auto'`                          | `'auto'`                              |  否  | `'responses'` / `'chat'` 原样使用 endpoint；`'auto'` 按 `/responses` / `/chat/completions` 后缀识别，其余视为 base URL                                                                                 |
| `providers[].models`                                | `ChatModel[]`                                              | —                                     |  是  | 至少 1 个，否则抛 `Error('[createOpenAITransport] Provider "<id>" 未配置 models')`；`id` 跨 Provider 全局唯一，重复抛 `Error('[createOpenAITransport] 模型 id "<id>" 重复（跨 Provider 须全局唯一）')` |
| `providers[].apiKey` / `headers` / `applyReasoning` | 可选字段                                                   | `undefined`                           |  否  | `headers` 与全局合并且 Provider 优先；`applyReasoning` 缺省 chat 写 `body.reasoning_effort`、responses 写 `body.reasoning.effort`                                                                      |
| `headers` / `body`                                  | `Record<string, ...>`                                      | `undefined`                           |  否  | 全局请求头与额外请求体字段；chat 模式强制合并 `stream_options.include_usage: true`                                                                                                                     |
| `retry`                                             | `OpenAIRetryOptions`                                       | `{ maxRetries: 0, baseDelayMs: 500 }` |  否  | 仅重试 HTTP `429 / 502 / 503 / 504`，按 `baseDelayMs * 2^attempt` 退避并遵守 `signal` 中断                                                                                                             |
| `onRequest`                                         | `(ctx: OpenAIRequestHookContext) => void \| Promise<void>` | `undefined`                           |  否  | 每次请求（含重试）发起前调用，可原地修改 `url` / `headers` / `body`                                                                                                                                    |

## 方法与事件

### useChat 返回方法与行为

| 方法                                       | 签名                                         | 行为与空操作条件                                                                                                                                                       |
| ------------------------------------------ | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `send`                                     | `(content, attachments?) => void`            | 空内容且无附件为空操作；session 转发 `transport.send`；客户端空闲立即执行、生成中入队                                                                                  |
| `abort`                                    | `() => void`                                 | 客户端中止 `AbortController` 并以 `{ ok: false }` 结束挂起交互、保留队列；session 调用 `transport.cancel()`；作用域销毁时自动调用 `abort()`                            |
| `regenerate`                               | `(messageId?) => void`                       | 重新生成指定用户/助手消息所在轮次（缺省末轮）；session 模式、生成中或找不到目标用户消息时为空操作                                                                      |
| `editAndResend`                            | `(messageId, content, attachments?) => void` | 修改指定用户消息并截断其后历史重发；session 模式、生成中或目标非用户消息为空操作                                                                                       |
| `clear`                                    | `() => void`                                 | 生成中先中止；重置 `messages`、`queue`、`pendingInteractions`、`error` 与三级 usage（session 模式执行本地 fold 归零）                                                  |
| `respondInteraction`                       | `(id, ok, value?) => void`                   | 统一响应 `pendingInteractions` 中的交互（审批、提问、自定义），客户端与 Session 同构                                                                                   |
| `respondToolCall`                          | `(toolCallId, approved) => void`             | 按 `callId` 匹配挂起的 `approval` 交互并转发给 `respondInteraction`                                                                                                    |
| `enqueue` / `startQueued` / `removeQueued` | 队列操作                                     | 仅客户端模式生效（session 下 `enqueue` 仅返回对象不入队，`startQueued` 为空操作，`removeQueued` 返回 `undefined`）；自然完成时 FIFO 自动接续，`abort`/`error` 保留队列 |

### 工具并行编排与流式增量规则

- **流式工具增量**：`onToolCallDelta`（或 Session `tool/call-delta`）实时创建或追加 `ChatToolCall`（`status: 'streaming'`）；完整 `onToolCall`（或 `tool/call`）到达后将状态置为 `pending`。
- **并行与串行混合批次**：单轮中相邻连续的 `parallel: true` 工具自动合并为一组经 `Promise.all` 并行执行；非并行工具串行执行；每次 `execute(args, ctx)` 与 `ctx.signal` 竞速，中止后工具置 `status: 'error', error: 'Aborted'`。
- **自定义交互挂起**：工具在 `execute` 内调用 `await ctx.requestInteraction({ kind: 'custom', customKind: '...', payload })` 可将自定义交互推入 `pendingInteractions` 并暂停等待 UI 调用 `respondInteraction(id, true, value)`。

### createServerTransport 保障机制

- **游标与乱序丢弃**：每次 `open()` 维护独立 `lastSeq` 游标；`seq <= lastSeq` 丢弃并 `console.warn('[ChatSessionTransport] 丢弃乱序事件 seq=... lastSeq=...')`。瞬态帧（如无 `seq` 的 chunk）跳过乱序门。
- **断线增量补拉**：`adapter` 触发 `onDisconnect` 时自动调用 `fetchHistory(lastSeq != null ? { afterSeq: lastSeq } : undefined)` 补拉缺失事件再按序交付。
- **动作去重**：`send` / `cancel` 忙碌期互斥忽略重复触发；`respond` 按 `rpcId` 独立去重（不阻塞并发交互）；`selectModel` 采用 latest-wins（忙碌期保留最后一次目标，完成后立即补发）。

## 典型示例

### 并行工具、审批交互与流式工具增量

```vue
<script setup lang="ts">
import {
  useChat,
  createOpenAITransport,
  defineTool,
  getMessageText,
  getMessageToolCalls
} from '@veltra/ai/chat'
import { ref } from 'vue'

const transport = createOpenAITransport({
  providers: [{ id: 'proxy', endpoint: 'https://<你的代理地址>/v1', models: [{ id: '<模型id>' }] }],
  retry: { maxRetries: 2, baseDelayMs: 500 }
})

const tools = [
  defineTool<{ city: string }, { temp: number }>({
    name: 'getWeather',
    description: '查询城市天气',
    parallel: true,
    parameters: { type: 'object', properties: { city: { type: 'string' } }, required: ['city'] },
    execute: async ({ city }) => ({ temp: city === '北京' ? 22 : 26 })
  }),
  defineTool<{ path: string }, { deleted: string }>({
    name: 'deleteFile',
    description: '删除指定文件',
    needsConfirm: true,
    parameters: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] },
    execute: async ({ path }) => ({ deleted: path })
  })
]

const chat = useChat({ transport, tools, onError: (err) => console.error(err.message) })

const input = ref('')
</script>

<template>
  <div>
    <div v-for="msg in chat.messages.value" :key="msg.id">
      <div>{{ msg.role }}：{{ getMessageText(msg) }}</div>
      <div v-for="call in getMessageToolCalls(msg)" :key="call.id">
        [{{ call.name }} · {{ call.status }}] {{ call.arguments }}
      </div>
    </div>

    <div v-for="item in chat.pendingInteractions.value" :key="item.id">
      <template v-if="item.kind === 'approval'">
        <span>待确认：{{ item.payload.toolName }}</span>
        <button type="button" @click="chat.respondInteraction(item.id, true)">批准</button>
        <button type="button" @click="chat.respondInteraction(item.id, false)">拒绝</button>
      </template>
    </div>

    <input
      v-model="input"
      @keydown.enter="
        chat.send(input)
        input = ''
      "
    />
    <button v-if="chat.running.value" type="button" @click="chat.abort()">停止</button>
    <button v-else type="button" @click="chat.regenerate()">重新生成</button>
  </div>
</template>
```

### 自定义函数型 ChatTransport（支持流式工具参数与 wire 展开）

```ts
import { toWireMessages, type ChatTransport } from '@veltra/ai/chat'

export const customTransport: ChatTransport = async (req, handlers) => {
  // toWireMessages 将 v3 的 assistant.parts 展开为标准 user/assistant/tool 消息序列
  const wireMessages = toWireMessages(req.messages)

  const res = await fetch('https://<你的代理地址>/my-chat-api', {
    method: 'POST',
    signal: req.signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: wireMessages,
      systemPrompt: req.systemPrompt,
      model: req.model,
      reasoningLevel: req.reasoningLevel,
      tools: req.tools?.map((t) => ({
        name: t.name,
        description: t.description,
        parameters: t.parameters
      }))
    })
  })
  if (!res.ok) {
    if (!req.signal.aborted) handlers.onError?.(new Error(`HTTP ${res.status}`))
    return
  }

  handlers.onReasoningDelta?.('先确认参数')
  handlers.onToolCallDelta?.({ id: 'call-1', name: 'lookupOrder', argumentsDelta: '{"orderId":' })
  handlers.onToolCallDelta?.({ id: 'call-1', argumentsDelta: '"A001"}' })
  handlers.onToolCall?.({ id: 'call-1', name: 'lookupOrder', arguments: '{"orderId":"A001"}' })
  handlers.onTextDelta('正在为你查询订单。')
  handlers.onUsage?.({ promptTokens: 20, completionTokens: 12, totalTokens: 32 })
}
```

### 服务端会话：createServerTransport + ChatSessionAdapter

```vue
<script setup lang="ts">
import {
  useChat,
  createServerTransport,
  isServerTransport,
  getMessageText,
  type ChatSessionAdapter
} from '@veltra/ai/chat'

const adapter: ChatSessionAdapter = {
  subscribe(handlers) {
    let seq = 0
    const timers = [
      setTimeout(() => handlers.onEvent({ type: 'running', running: true }), 0),
      setTimeout(
        () => handlers.onEvent({ type: 'assistant/chunk', messageId: 'a1', delta: '你好' }),
        80
      ),
      setTimeout(
        () =>
          handlers.onEvent({
            type: 'assistant/message',
            messageId: 'a1',
            seq: ++seq,
            parts: [{ type: 'text', id: 'p1', text: '你好！' }]
          }),
        160
      ),
      setTimeout(() => handlers.onEvent({ type: 'finish' }), 200)
    ]
    return () => timers.forEach(clearTimeout)
  },
  async send(content) {
    console.log('发送至服务端：', content)
  },
  async cancel() {},
  async respond(rpcId, ok, value) {
    console.log('响应交互：', rpcId, ok, value)
  },
  async fetchHistory(options) {
    console.log('拉取历史参数：', options?.beforeSeq, options?.afterSeq)
    return { events: [], hasMore: false }
  },
  async selectModel(provider, model) {
    console.log('切换模型：', provider, model)
  }
}

const transport = createServerTransport(adapter)
console.log(isServerTransport(transport)) // => true

const chat = useChat({ transport, onError: (err) => console.error(err.message) })

chat.send('在吗')
</script>

<template>
  <div>
    <div v-for="msg in chat.messages.value" :key="msg.id">
      {{ msg.role }}：{{ getMessageText(msg) }}
    </div>
    <div v-if="chat.title.value">{{ chat.title.value }}</div>
  </div>
</template>
```

## 注意事项

> [!WARNING]
>
> - **v3 无头签名变更**：本库是 `useChat(options: UseChatOptions)`（传 `transport` / `tools` / `onError` 等字段），**不是**旧版 `useChat({ props, emit })`，也不是 React AI SDK 的 `useChat`。
> - **零 UI 依赖**：`@veltra/ai/chat` 不包含任何 `.vue` 组件或样式，`useChat` 不会自动注入 `askQuestion` 内置工具；需要内置提问工具时使用 `UAiChat` 或自行经 `builtinTools` 传入。
> - **统一交互替代旧字段**：`pendingApprovals`、`pendingQuestion` 与 `respondSession` 已移除，统一收口为 `pendingInteractions: Ref<ChatInteraction[]>` 与 `respondInteraction(id, ok, value?)`。
> - **传输层回调契约**：`onToolCallDelta` 仅用于流式展示增量；`onToolCall` 必须传递完整 JSON 字符串；`signal.aborted` 后禁止再调用 `onError`；接口未返回 usage 时禁止调用 `onUsage` 或填 0 充数。
> - **生产环境密钥隔离**：`createOpenAITransport` 的 `endpoint` 必须指向同源或服务端代理，禁止将 `apiKey` 编译进前端产物。
> - **`fetchHistory` 入参变更**：`ChatSessionAdapter.fetchHistory` 接收对象参数 `options?: ChatFetchHistoryOptions`（`{ beforeSeq?, afterSeq? }`），不再接收裸数字 `beforeSeq`。

## 常见问题

### 报错 `[createOpenAITransport] providers 不能为空` 或 `Provider "<id>" 未配置 models`

原因：`providers` 为空数组，或某个 Provider 缺少非空 `models`。修复：至少提供一个 Provider 且配置至少一个模型：

```ts
import { createOpenAITransport } from '@veltra/ai/chat'

const transport = createOpenAITransport({
  providers: [{ id: 'p', endpoint: '/api/ai/v1', models: [{ id: '<模型id>' }] }]
})
console.log(transport.defaultModel) // => '<模型id>'
```

### `error` 报错 `未找到模型 "<id>" 对应的 Provider`

原因：`model` 值不在任何 Provider 的 `models[].id` 内。修复：让 `model` 取 `transport.defaultModel` 或留空由 `useChat` 自动回落到 `transport.models[0].id`。
