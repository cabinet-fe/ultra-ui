---
title: UAiChat AI 对话组件
description: '@veltra/ai 的 AI 对话组合壳层：必填 transport 接入 OpenAI 兼容或服务端 Session 后端，内置有序 parts 消息流、并行与流式工具编排、统一底部停靠交互（审批与提问）、侧边面板、待发送队列、国际化词典与可扩展 smooth-mark Markdown 渲染。'
aliases: [AiChat, ai-chat, AI 对话, 聊天组件, Chat]
keywords:
  [
    useChat,
    createOpenAITransport,
    defineTool,
    defineToolMeta,
    useChatPanel,
    useQueueEditor,
    DEFAULT_AI_LOCALE,
    resolveLocale,
    DEFAULT_EXTENSIONS,
    sanitizeUrl,
    serializeTableMarkdown,
    ChatMessagePart,
    ChatInteraction,
    builtinTools,
    maxToolRounds,
    toolIconMatcher,
    panelPolicy,
    clearable,
    createQuestionToolMeta,
    AiMarkdownOptions,
    editAndResend
  ]
---

# UAiChat AI 对话组件

`@veltra/ai` 导出 Vue 组件 `UAiChat`：完整对话 UI 组合壳层，覆盖有序 `parts` 消息流、流式 Markdown 渲染、并行与流式工具调用编排、统一底部停靠交互（审批与提问）、右侧侧边面板、待发送队列、多模型/推理等级选择与附件上传。`transport` 必填。纯无头自绘 UI 改用 `@veltra/ai/chat` 的 `useChat`（见 `ai/use-chat.md`）；局部独立拼装使用 17 个独立 `UAi*` 组件（见 `ai/ai-composer.md`、`ai/ai-display-components.md`）。

## 快速上手

前置：应用入口已执行 `import '@veltra/styles/normalize'` 并调用 `@veltra/styles/theme` 的 `loadTheme()`。组件样式随 `import { UAiChat } from '@veltra/ai'` 自动按需加载（也可引入 `@veltra/ai/style`）。根节点 `height: 100%`，父容器必须提供明确高度。

```vue
<script setup lang="ts">
import { UAiChat, createOpenAITransport } from '@veltra/ai'

// 指向服务端代理；API Key 仅留在服务端，禁止下发浏览器
const transport = createOpenAITransport({
  providers: [
    {
      id: 'proxy',
      endpoint: 'https://<你的代理地址>/v1',
      models: [{ id: '<模型id>', label: '<显示名>', contextWindow: 128000 }]
    }
  ]
})
</script>

<template>
  <div style="height: 100vh">
    <!-- 未传 models 时自动回落读取 transport.models 并选中默认模型 -->
    <UAiChat :transport="transport" />
  </div>
</template>
```

## API 签名

```ts
import type {
  AskQuestionAnswer,
  AskQuestionItem,
  ChatAssistantMessage,
  ChatAttachment,
  ChatInteraction,
  ChatMessage,
  ChatModelOption,
  ChatQueuedMessage,
  ChatSessionTransport,
  ChatTokenUsage,
  ChatTool,
  ChatToolCall,
  ChatToolMeta,
  ChatToolPanelAutoOpen,
  ChatTransport,
  ChatUserMessage
} from '@veltra/ai'
import type {
  EngineOptions,
  MarkdownNode,
  ParseOptions,
  ParserExtension,
  RenderContext,
  RenderOptions,
  TableNode
} from 'smooth-mark'
import type { Component, ComputedRef, MaybeRefOrGetter, Ref, VNodeChild } from 'vue'

export interface AiChatProps {
  /** 传输层（必填）；函数型 ChatTransport 或 kind: 'session' 会话对象 */
  transport: ChatTransport | ChatSessionTransport
  /** 工具列表；函数 transport 传 ChatTool[]，session 传 ChatToolMeta[] */
  tools?: (ChatTool | ChatToolMeta)[]
  /** 内置工具控制（仅函数 transport 生效）：true 默认注入 askQuestion；false 禁用；数组自定义 */
  builtinTools?: boolean | ChatTool[]
  systemPrompt?: string
  /** 单次发送最大生成轮次，默认 10 */
  maxToolRounds?: number
  /** 消息列表，支持 v-model:messages 受控 */
  messages?: ChatMessage[]
  /** 可选模型列表；未传时自动回落至 transport.models */
  models?: ChatModelOption[]
  /** 当前模型 id，支持 v-model:model */
  model?: string
  /** 当前推理等级，支持 v-model:reasoning-level */
  reasoningLevel?: string
  /** 空闲时快捷提问（点击即发送）；字符串按单项处理 */
  welcome?: string | string[]
  /** 输入框空闲占位文案；缺省取 locale.inputPlaceholder */
  placeholder?: string
  /** 附件 accept 类型，缺省不限制 */
  accept?: string
  /** 单个附件最大字节数，默认 10485760（10MB） */
  maxAttachmentSize?: number
  /** 自定义本地文件转附件解析器（上传、拖拽、粘贴统一经过此钩子） */
  resolveAttachment?: ChatAttachmentResolver
  /** smooth-mark Markdown 渲染定制配置 */
  rendererProps?: AiMarkdownOptions
  /** 是否展示缓存命中 / 未命中等 token 明细，默认 false */
  tokenUsageDetail?: boolean
  /** 覆盖包内 toolName -> icon 映射（精确名优先） */
  toolIcons?: Record<string, Component>
  /** 自定义工具名到图标的匹配器 */
  toolIconMatcher?: (name: string) => Component | undefined
  /** 侧边面板多标签复用、数量上限与自动打开策略 */
  panelPolicy?: AiChatPanelPolicy
  /** 是否展示清除会话按钮，默认 true */
  clearable?: boolean
  /** 国际化文案覆写 */
  locale?: Partial<AiLocale>
  /** 只读：隐藏输入区、禁用欢迎语发送与队列编辑，默认 false */
  readonly?: boolean
}

export interface AiChatEmits {
  (e: 'update:messages', messages: ChatMessage[]): void
  (e: 'update:model', model: string | undefined): void
  (e: 'update:reasoningLevel', reasoningLevel: string | undefined): void
  (e: 'send', message: ChatUserMessage): void
  (e: 'finish', message: ChatAssistantMessage): void
  (e: 'error', error: Error): void
  (e: 'tool-call', toolCall: ChatToolCall): void
}

/** 模板引用暴露成员（defineExpose 的 Ref 已自动解包） */
export interface AiChatExposed {
  send: (content: string, attachments?: ChatAttachment[]) => void
  abort: () => void
  regenerate: (messageId?: string) => void
  editAndResend: (messageId: string, content: string, attachments?: ChatAttachment[]) => void
  clear: () => void
  error: Error | null
  pendingInteractions: ChatInteraction[]
  respondInteraction: (id: string, ok: boolean, value?: unknown) => void
  tokenUsage: ChatTokenUsage | null
  lastTurnUsage: ChatTokenUsage | null
  queue: ChatQueuedMessage[]
  startQueued: (id: string) => void
  removeQueued: (id: string) => ChatQueuedMessage | undefined
  enqueue: (content: string, attachments?: ChatAttachment[], beforeId?: string) => ChatQueuedMessage
}

/** 宿主显式声明已消毒的安全 HTML 片段（用于 highlightCode / renderMath） */
export interface AiMarkdownTrustedHtml {
  html: string
}

export type AiMarkdownNodeType = MarkdownNode['type']

export type AiMarkdownNodeRenderer<K extends AiMarkdownNodeType = AiMarkdownNodeType> = (
  node: Extract<MarkdownNode, { type: K }>,
  context: RenderContext<VNodeChild>,
  defaultRender: () => VNodeChild
) => VNodeChild

export type AiMarkdownRendererMap = Partial<{
  [K in AiMarkdownNodeType]: AiMarkdownNodeRenderer<K> | undefined
}>

export interface AiMarkdownCalloutConfig {
  title?: string
  tone?: 'info' | 'success' | 'warning' | 'danger'
  icon?: Component
}

export interface AiMarkdownOptions {
  /** 全量覆盖语法扩展；缺省为 DEFAULT_EXTENSIONS（gfm + math + 7 种提示容器，不含 raw html） */
  extensions?: readonly ParserExtension[]
  /** 在 DEFAULT_EXTENSIONS 基础上增量追加语法扩展（仅未指定 extensions 时生效） */
  extraExtensions?: readonly ParserExtension[]
  /** 流式未闭合行内语法策略，默认 'optimistic' */
  inlineUnclosed?: EngineOptions['inlineUnclosed']
  decodeEntity?: ParseOptions['decodeEntity']
  /** 覆盖任意 AST 节点 Vue 渲染函数；第 3 参数 defaultRender 可回落默认渲染 */
  renderer?: AiMarkdownRendererMap
  fallback?: RenderOptions<VNodeChild>['fallback']
  /** 是否在新标签页打开外链（附 rel="noopener noreferrer"），默认 true */
  openLinksInNewTab?: boolean
  /** 代码块高亮钩子：返回 VNodeChild 安全渲染；返回 { html } 走 innerHTML；返回 null/undefined 回落纯文本 */
  highlightCode?: (
    code: string,
    lang: string,
    meta: string
  ) => VNodeChild | AiMarkdownTrustedHtml | null | undefined
  /** LaTeX 数学公式渲染钩子：约定同 highlightCode */
  renderMath?: (
    latex: string,
    display: boolean
  ) => VNodeChild | AiMarkdownTrustedHtml | null | undefined
  /** URL 转换钩子：在内置 sanitizeUrl 后执行，返回 null 拦截并降级纯文本 */
  transformUrl?: (url: string, kind: 'link' | 'image') => string | null
  /** 自定义或覆盖 Callout 容器配置（键为容器名） */
  callouts?: Record<string, AiMarkdownCalloutConfig>
  /** 复制成功时是否额外弹出 toast 提示，默认 false */
  copyToast?: boolean
}

/** 配套工具、文案、Markdown 与布局辅助导出 */
export function defineTool<A = Record<string, unknown>, R = unknown>(tool: ChatTool<A, R>): ChatTool<A, R>
export function defineToolMeta<A = Record<string, unknown>, R = unknown>(meta: ChatToolMeta<A, R>): ChatToolMeta<A, R>
export function createQuestionToolMeta(options?: {
  name?: string
  label?: string
  icon?: Component
  render?: Component
  parseQuestions?: (toolCall: ChatToolCall) => AskQuestionItem[]
  parseAnswers?: (toolCall: ChatToolCall) => AskQuestionAnswer[] | undefined
}): ChatToolMeta

export const DEFAULT_AI_LOCALE: Readonly<AiLocale>
export function resolveLocale(override?: Partial<AiLocale>): AiLocale

export const DEFAULT_EXTENSIONS: readonly ParserExtension[]
export function sanitizeUrl(raw: string, allowDataImage?: boolean): string | null
export function serializeTableMarkdown(node: TableNode): string

export interface AiChatPanelPolicy {
  /** 最大同时打开的标签数（默认 6；传 Infinity 或 <= 0 表示不限制） */
  maxTabs?: number
  /** 未声明 tool.panelKey 时的默认复用策略（默认 'call'） */
  tabMode?: 'call' | 'tool' | 'single'
  /** 未声明 tool.panelAutoOpen 时的默认自动打开时机（默认 'success'） */
  defaultAutoOpen?: ChatToolPanelAutoOpen
  /** 单轮（按 assistant 消息划分）最多自动抢焦点次数（默认 1；Infinity 不限制，0 不自动抢焦点） */
  maxAutoFocusPerTurn?: number
  /** 宿主级动态覆写钩子（优先级高于 tool.panelKey / tool.panelAutoOpen） */
  resolve?: (ctx: {
    toolCall: ChatToolCall
    tool: ChatTool | ChatToolMeta | undefined
    args: Record<string, unknown> | undefined
    result: unknown
  }) => { key?: string; autoOpen?: ChatToolPanelAutoOpen } | void
}

/** 独立拼装时复用侧边面板与队列编辑状态 */
export function useChatPanel(options: {
  messages: MaybeRefOrGetter<readonly ChatMessage[]>
  toolMap: MaybeRefOrGetter<Record<string, ChatTool | ChatToolMeta | undefined>>
  toolIcons?: MaybeRefOrGetter<Record<string, Component> | undefined>
  toolIconMatcher?: MaybeRefOrGetter<((name: string) => Component | undefined) | undefined>
  panelPolicy?: MaybeRefOrGetter<AiChatPanelPolicy | undefined>
}): {
  panelCalls: ComputedRef<readonly ChatToolCall[]>
  openPanelCalls: ComputedRef<readonly ChatToolCall[]>
  panelTabs: ComputedRef<AiSidePanelTab[]>
  activeTabKey: Ref<string | null>
  activePanelCallId: ComputedRef<string | null>
  activePanelCall: ComputedRef<ChatToolCall | null>
  panelOpen: ComputedRef<boolean>
  openPanel: (toolCallId: string) => void
  selectTab: (tabKey: string) => void
  closeTab: (tabKey: string) => void
  closePanel: () => void
}

export function useQueueEditor(options: {
  queue: Ref<ChatQueuedMessage[]>
  removeQueued: (id: string) => ChatQueuedMessage | undefined
  enqueue: (content: string, attachments?: ChatAttachment[], beforeId?: string) => ChatQueuedMessage
  composer: MaybeRefOrGetter<{
    getContent: () => string
    setContent: (content: string) => void
    addAttachments?: (items: ChatAttachment[]) => void
  } | null | undefined>
  attachments?: Ref<ChatAttachment[]>
  onRestoreAttachments?: (items: ChatAttachment[]) => void
  send?: (content: string, attachments?: ChatAttachment[]) => void
}): {
  editingSuccessor: Ref<string | null | undefined>
  startEdit: (id: string) => void
  restoreEditing: () => void
  submitOrSend: (
    content: string,
    attachments?: ChatAttachment[],
    fallbackSend?: (content: string, attachments?: ChatAttachment[]) => void
  ) => void
}
```

## 参数说明

| 参数                | 类型                                       | 默认                                                                                  | 必填 | 约束                                                                                                                                                                                                    |
| ------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------- | :--: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `transport`         | `ChatTransport \| ChatSessionTransport`    | —                                                                                     |  是  | 函数型（`createOpenAITransport()`）与 `kind: 'session'` 对象（`createServerTransport()`）互斥                                                                                                           |
| `tools`             | `(ChatTool \| ChatToolMeta)[]`             | `undefined`                                                                           |  否  | 函数 transport 下仅保留含 `execute` 的 `ChatTool`；session 下只读取渲染元信息；与启用的 `builtinTools` 同名时内置优先                                                                                   |
| `builtinTools`      | `boolean \| ChatTool[]`                    | `true`                                                                                |  否  | 仅函数 transport 生效；`true` 注入内置 `askQuestion`（装配 `AskQuestionRender`）；`false` 禁用；数组为自定义内置工具列表                                                                                |
| `systemPrompt`      | `string`                                   | `undefined`                                                                           |  否  | 仅透传给模型，不参与 UI 渲染                                                                                                                                                                            |
| `maxToolRounds`     | `number`                                   | `10`                                                                                  |  否  | 一轮为一次模型生成及其工具执行；达到上限停止请求并触发 `finish`                                                                                                                                         |
| `messages`          | `ChatMessage[]`                            | `[]`                                                                                  |  否  | `v-model:messages`；采用 `ChatUserMessage \| ChatAssistantMessage` 判别联合，助手消息内容存于有序 `parts`                                                                                               |
| `models`            | `ChatModelOption[]`                        | `undefined`                                                                           |  否  | 未传且 `transport` 挂有 `.models` 时自动回落；为空数组时不显示模型选择器                                                                                                                                |
| `model`             | `string`                                   | `models[0].id`                                                                        |  否  | `v-model:model`；`models` 非空时自动校正为合法 id                                                                                                                                                       |
| `reasoningLevel`    | `string`                                   | `undefined`                                                                           |  否  | 支持 `v-model:reasoning-level`。切换模型时保留仍有效的等级，否则回落到 `defaultReasoningLevel` 或首项，无等级时清空。模型有多档推理时，滑轨首档默认使用中性底色，选中末档且该档未关闭推理时显示流光粒子 |
| `welcome`           | `string \| string[]`                       | `undefined`                                                                           |  否  | 字符串按单项处理；未传或为空时仅显示粒子球，不展示快捷提问                                                                                                                                              |
| `placeholder`       | `string`                                   | `'输入消息...'`                                                                       |  否  | 缺省取 `locale.inputPlaceholder`；生成中占位文案固定为「会话进行中，发送的消息将进入待发送队列」                                                                                                        |
| `accept`            | `string`                                   | `undefined`                                                                           |  否  | 透传给 `UAiContextPicker`，缺省不限制文件类型                                                                                                                                                           |
| `maxAttachmentSize` | `number`                                   | `10485760`                                                                            |  否  | 单个附件字节上限（10MB），超限拒绝读取                                                                                                                                                                  |
| `resolveAttachment` | `ChatAttachmentResolver`                   | `undefined`                                                                           |  否  | 自定义本地文件转附件解析器（返回 `ChatAttachment` 接管该文件，返回空值回退默认逻辑；上传/拖拽/粘贴统一经过）                                                                                            |
| `rendererProps`     | `AiMarkdownOptions`                        | `undefined`                                                                           |  否  | 定制 `smooth-mark` 扩展、高亮、公式、URL 过滤与节点渲染；流式封口原地调用 `engine.end()` 避免整树闪烁                                                                                                   |
| `tokenUsageDetail`  | `boolean`                                  | `false`                                                                               |  否  | `true` 时在用量环面板追加有数据的缓存命中/未命中/写入行；接口未返回 usage 时不显示用量环                                                                                                                |
| `toolIcons`         | `Record<string, Component>`                | `undefined`                                                                           |  否  | 键为工具名，精确名优先于 `toolIconMatcher` 与内置名称规则                                                                                                                                               |
| `toolIconMatcher`   | `(name: string) => Component \| undefined` | `undefined`                                                                           |  否  | 未命中 `toolIcons` 精确名时调用的动态图标匹配函数                                                                                                                                                       |
| `panelPolicy`       | `AiChatPanelPolicy`                        | `{ maxTabs: 6, tabMode: 'call', defaultAutoOpen: 'success', maxAutoFocusPerTurn: 1 }` |  否  | 控制侧边面板多标签数量上限（LRU 淘汰，`Infinity` 或 `<= 0` 不限）、默认复用策略、默认自动打开时机、单轮最多自动抢焦点次数与宿主级 `resolve` 覆写                                                        |
| `clearable`         | `boolean`                                  | `true`                                                                                |  否  | `false` 时隐藏工具栏左侧清除会话按钮                                                                                                                                                                    |
| `locale`            | `Partial<AiLocale>`                        | `DEFAULT_AI_LOCALE`                                                                   |  否  | 局部覆写内置文案（忽略 `undefined` 键），向下透传给消息列表、气泡、输入区与 Markdown                                                                                                                    |
| `readonly`          | `boolean`                                  | `false`                                                                               |  否  | `true` 时不渲染输入区，禁止编辑重发、重新生成、欢迎语发送与队列修改                                                                                                                                     |

## 方法与事件

### 事件

| 事件                    | payload                | 触发时机                                                                     |
| ----------------------- | ---------------------- | ---------------------------------------------------------------------------- |
| `update:messages`       | `ChatMessage[]`        | 消息在发送、工具批执行结束、流式收尾等关键节点变化（流式增量不逐字 emit）    |
| `update:model`          | `string \| undefined`  | 模型切换或自动校正                                                           |
| `update:reasoningLevel` | `string \| undefined`  | 推理等级切换或校正                                                           |
| `send`                  | `ChatUserMessage`      | 用户消息追加至列表或编辑重发后                                               |
| `finish`                | `ChatAssistantMessage` | 本轮自然完成（无更多工具调用、`terminal` 工具成功或达 `maxToolRounds` 上限） |
| `error`                 | `Error`                | transport 报错或抛错且未被中断                                               |
| `tool-call`             | `ChatToolCall`         | 模型每次产出完整工具调用（状态置为 `pending`）                               |
| `attachment-error`      | `[Error, File]`        | 透传 `UAiComposer` 附件读取、解析或大小校验失败事件                          |

### 暴露方法（模板引用）

通过 `const chatRef = useTemplateRef<AiChatExposed>('chatRef')` 访问。所有暴露方法均为同步调用且不抛错，非法调用按空操作处理：

- `send(content, attachments?)`：空闲时开启新轮，生成中自动进入待发送队列。
- `abort()`：中断当前生成与挂起交互（按取消处理），保留待发送队列。
- `regenerate(messageId?)`：重新生成指定用户/助手消息所在轮次（缺省末轮）；session 模式或生成中为空操作。
- `editAndResend(messageId, content, attachments?)`：修改指定用户消息并截断其后历史重新发送；session 模式或生成中为空操作。
- `clear()`：清空消息、队列、错误、待编辑锚点与 token 统计（生成中先中止）。
- `respondInteraction(id, ok, value?)`：统一响应 `pendingInteractions` 中的审批、提问或自定义交互。
- `enqueue(content, attachments?, beforeId?)` / `startQueued(id)` / `removeQueued(id)`：操作待发送队列；`enqueue` 返回新建 `ChatQueuedMessage`，`removeQueued` 返回移除项或 `undefined`。

### 插槽

- `#welcome`：替换默认欢迎区，无作用域参数。
- `#composer-header`：输入区顶部扩展槽，无作用域参数。
- `#toolbar-left="{ addAttachments, addFiles, disabled }"`：追加在内置上下文拾取与清除按钮之后。
- `#toolbar-right="{ disabled }"`：追加在用量环与模型/推理选择器之前。
- `#action="{ running, disabled, hasContent, showStop, send, abort }"`：替换发送/停止按钮。
- `#tool-<name>="{ toolCall, args, result }"`：自定义指定工具的内容展示（`args` 与 `result` 已按 JSON 预解析）；工具定义了 `render` 时 `render` 优先。

### 内置编排行为

- **统一交互停靠**：客户端与 Session 模式下挂起的提问（`kind: 'question'`）与审批（`kind: 'approval'`）统一固定停靠在输入区上方，不随消息列表滚动；流内对应工具卡与提问卡通过 `dockedInteractionCallIds` 抑制重复控件，回答或审批完成后摘要留在流内原位。
- **有序 `parts` 渲染与并行工具**：一轮对话在单条 `ChatAssistantMessage.parts` 中按到达顺序累积 `reasoning` / `tool` / `text` / `custom`。相邻 `parallel: true` 工具并行执行时，步骤行实时展示「正在执行 N 个工具 · …」；`renderTo: 'reply'` 工具直接渲染于回复流外层并切分前后步骤段；`renderTo: 'panel'` 在右侧 `UAiSidePanel` 通过多标签栏展示，默认 `maxTabs: 6`（LRU 淘汰）、`tabMode: 'call'`、`defaultAutoOpen: 'success'`（历史回填的已 `done` 消息不误弹面板）、`maxAutoFocusPerTurn: 1`（同轮后续完成项在后台建 tab 不抢焦点），可通过工具的 `panelKey` / `panelAutoOpen` 与 `panelPolicy` 定制语义复用与打开时机；容器宽度 `< 680px` 时侧面板降级为右侧浮层抽屉并隐藏会话导航。
- **Markdown 渲染**：基于 `smooth-mark`，流式阶段默认 `inlineUnclosed: 'optimistic'`；流式转终态若内容以前缀衔接，原地调用 `engine.end()` 封口保留已有 DOM 不重排；默认安全过滤危险协议（`sanitizeUrl`），代码块与表格内置复制按钮（表格按 `serializeTableMarkdown` 序列化为标准 GFM）。

## 典型示例

### 工具编排：defineTool 并行工具、审批、终结工具与自定义插槽

```vue
<script setup lang="ts">
import {
  UAiChat,
  createOpenAITransport,
  defineTool,
  getMessageText,
  type ChatAssistantMessage
} from '@veltra/ai'

const transport = createOpenAITransport({
  providers: [
    {
      id: 'proxy',
      endpoint: 'https://<你的代理地址>/v1',
      models: [{ id: '<模型id>', label: '<显示名>' }]
    }
  ],
  retry: { maxRetries: 2, baseDelayMs: 500 }
})

const lookupOrder = defineTool<{ orderId: string }, { orderId: string; status: string }>({
  name: 'lookupOrder',
  description: '按订单号查询订单状态',
  parallel: true, // 与相邻 parallel 工具并发执行
  summarize: (args) => (args?.orderId ? `订单 ${args.orderId}` : ''),
  parameters: {
    type: 'object',
    properties: { orderId: { type: 'string' } },
    required: ['orderId']
  },
  execute: async ({ orderId }) => {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`)
    if (!res.ok) throw new Error(`查询失败（${res.status}）`)
    return res.json()
  }
})

const deleteFile = defineTool<{ path: string }, { deleted: string }>({
  name: 'deleteFile',
  description: '删除指定路径的文件',
  needsConfirm: true, // 执行前在底部停靠区弹出审批横幅
  parameters: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] },
  execute: async ({ path }) => {
    await fetch(`/api/files?path=${encodeURIComponent(path)}`, { method: 'DELETE' })
    return { deleted: path }
  }
})

const getWeather = defineTool<{ city: string }, { city: string; temperature: number }>({
  name: 'getWeather',
  description: '查询城市实时天气并直接以卡片答复',
  terminal: true, // 成功后不再回灌模型，工具 UI 即最终答复
  renderTo: 'reply',
  parameters: { type: 'object', properties: { city: { type: 'string' } }, required: ['city'] },
  execute: async ({ city }) => {
    const res = await fetch(`/api/weather?city=${encodeURIComponent(city)}`)
    if (!res.ok) throw new Error(`天气接口异常（${res.status}）`)
    return res.json()
  }
})

const tools = [lookupOrder, deleteFile, getWeather]

const onFinish = (message: ChatAssistantMessage) => {
  console.log('本轮正文：', getMessageText(message))
}
</script>

<template>
  <div style="height: calc(100vh - 40px)">
    <UAiChat
      :transport="transport"
      :tools="tools"
      :welcome="['北京天气怎么样', '查一下订单 A001']"
      token-usage-detail
      @finish="onFinish"
      @error="(err: Error) => console.error(err.message)"
    >
      <template #tool-getWeather="{ toolCall, result }">
        <div v-if="result && typeof result === 'object'">
          {{ (result as { city: string; temperature: number }).city }}：{{
            (result as { city: string; temperature: number }).temperature
          }}°C
        </div>
        <span v-else-if="toolCall.status === 'error'">查询失败：{{ toolCall.error }}</span>
        <span v-else>查询中…</span>
      </template>
    </UAiChat>
  </div>
</template>
```

### 受控消息、编辑重发、国际化与 Markdown 定制

```vue
<script setup lang="ts">
import {
  UAiChat,
  createOpenAITransport,
  type AiChatExposed,
  type AiMarkdownOptions,
  type ChatMessage
} from '@veltra/ai'
import { ref, useTemplateRef, watch } from 'vue'

const transport = createOpenAITransport({
  providers: [{ id: 'proxy', endpoint: 'https://<你的代理地址>/v1', models: [{ id: '<模型id>' }] }]
})

const messages = ref<ChatMessage[]>([])
watch(messages, (list) => localStorage.setItem('chat-v3', JSON.stringify(list)), { deep: true })

const chatRef = useTemplateRef<AiChatExposed>('chatRef')

const markdownOptions: AiMarkdownOptions = {
  // 仅放行 https 链接，其余降级为纯文本
  transformUrl: (url, kind) => (kind === 'link' && !url.startsWith('https://') ? null : url),
  // 显式返回 { html } 才走 innerHTML，纯字符串默认安全转义
  highlightCode: (code, lang) => (lang ? `[${lang}]\n${code}` : null)
}

const sendAndControl = () => {
  chatRef.value?.send('总结上文要点')
  const queued = chatRef.value?.enqueue('补充列出风险项')
  if (queued) chatRef.value?.startQueued(queued.id)
}

const resetAll = () => {
  chatRef.value?.clear()
  console.log('累计 token：', chatRef.value?.tokenUsage) // => null
}
</script>

<template>
  <div style="height: calc(100vh - 40px)">
    <UAiChat
      ref="chatRef"
      v-model:messages="messages"
      :transport="transport"
      :renderer-props="markdownOptions"
      :locale="{ inputPlaceholder: '输入你的问题...', send: '提交' }"
    />
    <button type="button" @click="sendAndControl">发送并插队</button>
    <button type="button" @click="resetAll">清空会话</button>
  </div>
</template>
```

### 只读回显有序 parts 历史与自定义欢迎区

```vue
<script setup lang="ts">
import { UAiChat, createOpenAITransport, type ChatMessage } from '@veltra/ai'

const transport = createOpenAITransport({
  providers: [{ id: 'proxy', endpoint: 'https://<你的代理地址>/v1', models: [{ id: '<模型id>' }] }]
})

const history: ChatMessage[] = [
  { id: 'm1', role: 'user', content: '帮我看看这个报错' },
  {
    id: 'm2',
    role: 'assistant',
    status: 'done',
    durationMs: 1420,
    parts: [
      { type: 'reasoning', id: 'r1', text: '定位堆栈中的空属性访问。', durationMs: 600 },
      { type: 'text', id: 't1', text: '这是 **TypeError**：读取了 `undefined` 的属性。' }
    ]
  }
]
</script>

<template>
  <div style="height: 480px">
    <UAiChat :transport="transport" readonly :messages="history">
      <template #welcome>
        <div>工单已关闭，如需继续请新建工单</div>
      </template>
    </UAiChat>
  </div>
</template>
```

## 注意事项

> [!WARNING]
>
> - **v3 消息模型变更**：本库助手消息不再使用平面 `content` / `reasoning` / `toolCalls` / `contentOffset`，也不再生成独立 `role: 'tool'` 消息；全部内容按时间线存于 `ChatAssistantMessage.parts`。提取纯文本、思考或工具调用必须用 `getMessageText(msg)` / `getMessageReasoning(msg)` / `getMessageToolCalls(msg)`。
> - **生产环境禁止下发 API Key**：`endpoint` 必须指向同源或服务端代理，`apiKey` 仅限本机调试。
> - **`builtinTools` 边界**：`UAiChat` 默认在函数型 transport 下注入内置提问工具 `askQuestion`（`builtinTools: true`），同名优先于 `tools`；传入 `:builtin-tools="false"` 可关闭。Session 模式不注入内置工具，历史回放或定制渲染使用 `createQuestionToolMeta({ name, ... })`。`createAskQuestionTool` 不对外导出。
> - **统一交互停靠**：`UAiChat` 不暴露 `respondToolCall`（审批与提问已统一为 `pendingInteractions` + `respondInteraction(id, ok, value?)`，并自动停靠在输入区上方）。
> - **Markdown 安全边界**：`highlightCode` / `renderMath` 返回普通字符串时按纯文本渲染，仅显式返回 `{ html: string }`（`AiMarkdownTrustedHtml`）才写入 `innerHTML`，宿主必须先自行消毒；默认不启用 raw `html()`。
> - **与无头方案的选型**：需要完整 800px 限宽对话壳层、停靠交互、侧边面板与清除确认时用 `UAiChat`；需要自绘 UI 且零组件/样式依赖时直接从 `@veltra/ai/chat` 导入 `useChat`。

## 常见问题

### 创建 transport 时报错 `[createOpenAITransport] 模型 id "gpt-4o" 重复（跨 Provider 须全局唯一）`

原因：多个 `providers` 中配置了相同的 `models[].id`。修复：确保模型 `id` 跨 Provider 全局唯一：

```ts
import { createOpenAITransport } from '@veltra/ai'

const transport = createOpenAITransport({
  providers: [
    { id: 'p1', endpoint: '/api/ai/p1', models: [{ id: 'p1/gpt-4o', label: 'GPT-4o (主)' }] },
    { id: 'p2', endpoint: '/api/ai/p2', models: [{ id: 'p2/gpt-4o', label: 'GPT-4o (备)' }] }
  ]
})
console.log(transport.defaultModel) // => 'p1/gpt-4o'
```

### `error` 事件报 `请求失败（401）：...`

原因：服务端代理未注入有效鉴权头或上游 API Key 失效。修复：检查代理端 `Authorization: Bearer` 注入，或通过 `createOpenAITransport({ onRequest })` 动态写入当前会话鉴权头：

```ts
import { createOpenAITransport } from '@veltra/ai'

const transport = createOpenAITransport({
  providers: [{ id: 'proxy', endpoint: '/api/ai/v1', models: [{ id: 'gpt-5' }] }],
  onRequest: (ctx) => {
    ctx.headers['X-Session-Token'] = '<当前会话令牌>'
  }
})
console.log(transport.models.length) // => 1
```
