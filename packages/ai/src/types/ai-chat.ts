import type { DeconstructValue } from '@veltra/utils'
import type { Component, Ref } from 'vue'

import type { ChatSessionTransport } from '../chat/session'
import type {
  ChatAssistantMessage,
  ChatAttachment,
  ChatAttachmentResolver,
  ChatInteraction,
  ChatMessage,
  ChatQueuedMessage,
  ChatTokenUsage,
  ChatTool,
  ChatToolCall,
  ChatToolMeta,
  ChatToolPanelAutoOpen,
  ChatTransport,
  ChatUserMessage
} from '../chat/types'
import type { ChatModelOption } from '../providers'
import type { AiMarkdownOptions } from './ai-markdown'
import type { AiLocale } from './common'

/** 侧边面板默认标签复用策略：'call' 每次调用独立标签 | 'tool' 同工具名复用 | 'single' 单标签 */
export type AiChatPanelTabMode = 'call' | 'tool' | 'single'

/** 侧边面板宿主级策略解析上下文 */
export interface AiChatPanelPolicyContext {
  toolCall: ChatToolCall
  tool: ChatTool | ChatToolMeta | undefined
  args: Record<string, unknown> | undefined
  result: unknown
}

/** 侧边面板宿主级策略覆写结果 */
export interface AiChatPanelPolicyOverride {
  key?: string
  autoOpen?: ChatToolPanelAutoOpen
}

/** 侧边面板多标签策略（同时用于 UAiChat panelPolicy 与 useChatPanel） */
export interface AiChatPanelPolicy {
  /** 最大同时打开的标签数（默认 6；传 Infinity 或 <= 0 表示不限制） */
  maxTabs?: number
  /** 未声明 tool.panelKey 时的默认复用策略（默认 'call'） */
  tabMode?: AiChatPanelTabMode
  /** 未声明 tool.panelAutoOpen 时的默认自动打开时机（默认 'success'） */
  defaultAutoOpen?: ChatToolPanelAutoOpen
  /** 单轮（按 assistant 消息划分）最多自动抢焦点次数（默认 1；Infinity 不限制，0 不自动抢焦点） */
  maxAutoFocusPerTurn?: number
  /**
   * 宿主级动态覆写钩子（适合 Session 模式或集中式规则）。
   * 返回值优先级高于 tool.panelKey / tool.panelAutoOpen。
   */
  resolve?: (ctx: AiChatPanelPolicyContext) => AiChatPanelPolicyOverride | void
}

export interface AiChatProps {
  /** 传输层（必填）；函数型 ChatTransport 或 session 对象，可使用 createOpenAITransport / createServerTransport */
  transport: ChatTransport | ChatSessionTransport
  /**
   * 工具列表。函数 transport 传入 ChatTool[]（必有 execute）；
   * session 下可为 ChatToolMeta[]（仅渲染元信息）。ChatTool[] 仍可赋值。
   */
  tools?: (ChatTool | ChatToolMeta)[]
  /**
   * 内置工具控制（仅函数 transport 生效）：
   * true（默认）注入默认内置工具（如 askQuestion）；false 禁用内置工具；也可传入自定义内置工具列表。
   */
  builtinTools?: boolean | ChatTool[]
  systemPrompt?: string
  /**
   * 单次发送允许的最大生成轮次（一轮 = 一次模型生成 + 可能的工具执行），默认 10。
   * 模型持续调用工具不收敛时，达到上限即停止继续请求并发出 finish，防止失控循环。
   */
  maxToolRounds?: number
  /** 消息列表，支持 v-model:messages 受控 */
  messages?: ChatMessage[]
  /**
   * 可选模型列表；有值则在输入栏展示模型选择器。
   * 未传时若 transport 挂有 `.models`（如 OpenAITransport）将自动回落使用。
   */
  models?: ChatModelOption[]
  /** 当前模型 id，支持 v-model:model */
  model?: string
  /** 当前推理等级，支持 v-model:reasoning-level */
  reasoningLevel?: string
  /** 空闲时输入框上方的快捷提问（点击即发送）；字符串按单项处理 */
  welcome?: string | string[]
  /** 空会话欢迎区标题（可选，展示在粒子球下方、推荐卡片上方） */
  welcomeTitle?: string
  /** 有消息后的动态追问建议（点击即发送）；传入时优先于 getSuggestions */
  suggestions?: string[]
  /** 每轮回复完成后异步生成动态追问建议（含竞态保护） */
  getSuggestions?: (messages: ChatMessage[]) => Promise<string[]>
  placeholder?: string
  /** 附件 accept 类型（缺省不限制文件类型） */
  accept?: string
  /** 单个附件最大字节数，默认 10MB */
  maxAttachmentSize?: number
  /** 自定义本地文件转附件解析器（上传、拖拽、粘贴统一经过此钩子） */
  resolveAttachment?: ChatAttachmentResolver
  /** smooth-mark Markdown 渲染定制配置 */
  rendererProps?: AiMarkdownOptions
  /**
   * 是否展示 token 用量明细（缓存命中 / 未命中；缺字段不显示）。
   * 默认 false：用量环明细面板只列 总 / 输入 / 输出；true 时追加有数据的缓存项。
   * 接口未返回 usage 时不展示用量环。
   */
  tokenUsageDetail?: boolean
  /**
   * 覆盖包内 toolName → icon 映射（精确名优先于内置名称规则）。
   * 缺省不传则走内置表；未命中的名称仍用兜底图标，不得 throw。
   */
  toolIcons?: Record<string, Component>
  /** 自定义工具名到图标的匹配器 */
  toolIconMatcher?: (name: string) => Component | undefined
  /** 侧边面板多标签复用、数量上限与自动打开策略 */
  panelPolicy?: AiChatPanelPolicy
  /** 是否展示清除会话按钮，默认 true */
  clearable?: boolean
  /** 国际化文案覆写 */
  locale?: Partial<AiLocale>
  /** 只读：不展示输入区、欢迎语不可发送、队列无插队/编辑/移除。默认 false */
  readonly?: boolean
}

export interface AiChatEmits {
  (e: 'update:messages', messages: ChatMessage[]): void
  (e: 'update:model', model: string | undefined): void
  (e: 'update:reasoningLevel', reasoningLevel: string | undefined): void
  (e: 'send', message: ChatUserMessage): void
  /** 一轮对话完成（无更多工具调用、命中 terminal 工具或达到 maxToolRounds 上限） */
  (e: 'finish', message: ChatAssistantMessage): void
  (e: 'error', error: Error): void
  (e: 'tool-call', toolCall: ChatToolCall): void
  /** 附件读取、解析或大小校验失败时触发 */
  (e: 'attachment-error', error: Error, file: File): void
}

export interface _AiChatExposed {
  /** 发送一条用户消息（会话进行中时进入待发送队列） */
  send: (content: string, attachments?: ChatAttachment[]) => void
  /** 中断当前生成（保留待发送队列） */
  abort: () => void
  /** 重新生成指定消息（缺省重新生成末轮回复） */
  regenerate: (messageId?: string) => void
  /** 编辑指定用户消息并截断其后历史重新发送 */
  editAndResend: (messageId: string, content: string, attachments?: ChatAttachment[]) => void
  /** 清空消息、待发送队列与 token 统计（生成中会先中止） */
  clear: () => void
  /** 最近一次错误 */
  error: Ref<Error | null>
  /** 统一挂起交互队列（审批 / 提问 / 自定义） */
  pendingInteractions: Ref<ChatInteraction[]>
  /** 响应挂起交互 */
  respondInteraction: (id: string, ok: boolean, value?: unknown) => void
  /** 当前会话累计 token（从未收到 usage 时为 null） */
  tokenUsage: Ref<ChatTokenUsage | null>
  /** 最近一轮用户对话的 token（含工具多轮请求；该轮无 usage 时为 null） */
  lastTurnUsage: Ref<ChatTokenUsage | null>
  /** 待发送消息队列（会话进行中提交的消息按序排队，收尾后 FIFO 自动接续） */
  queue: Ref<ChatQueuedMessage[]>
  /** 立即执行队列中的某条：中断当前会话并插队为下一条 */
  startQueued: (id: string) => void
  removeQueued: (id: string) => ChatQueuedMessage | undefined
  /** 向队列插入一条消息（beforeId 插到某条之前，缺省追加尾部；空闲时自动消耗队首） */
  enqueue: (content: string, attachments?: ChatAttachment[], beforeId?: string) => ChatQueuedMessage
}

export type AiChatExposed = DeconstructValue<_AiChatExposed>
