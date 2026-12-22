import { safeRun } from '@cat-kit/core'

import type {
  ChatAssistantMessage,
  ChatAttachment,
  ChatMessage,
  ChatMessagePart,
  ChatMessageStatus,
  ChatTokenUsage,
  ChatToolCall,
  ChatToolPart,
  ChatUserMessage
} from './types'

/** 安全生成唯一 ID */
export function uid(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

/** 获取消息的纯文本内容（user 返回 content，assistant 拼接全部 text part） */
export function getMessageText(msg: ChatMessage): string {
  if (msg.role === 'user') return msg.content
  let text = ''
  for (const part of msg.parts) {
    if (part.type === 'text') text += part.text
  }
  return text
}

/** 获取助手消息的完整思考过程文本（user 返回空串） */
export function getMessageReasoning(msg: ChatMessage): string {
  if (msg.role === 'user') return ''
  let text = ''
  for (const part of msg.parts) {
    if (part.type === 'reasoning') text += part.text
  }
  return text
}

/** 获取助手消息中的所有工具调用（按 parts 出现顺序） */
export function getMessageToolCalls(msg: ChatMessage): ChatToolCall[] {
  if (msg.role === 'user') return []
  const calls: ChatToolCall[] = []
  for (const part of msg.parts) {
    if (part.type === 'tool') calls.push(part.toolCall)
  }
  return calls
}

/** 构造一条用户消息 */
export function createUserMessage(
  content: string,
  attachments?: ChatAttachment[]
): ChatUserMessage {
  const message: ChatUserMessage = { id: uid(), role: 'user', content, createdAt: Date.now() }
  if (attachments?.length) {
    message.attachments = attachments
  }
  return message
}

/** 构造一条助手消息 */
export function createAssistantMessage(
  parts: ChatMessagePart[] = [],
  status: ChatMessageStatus = 'streaming'
): ChatAssistantMessage {
  return { id: uid(), role: 'assistant', parts, status, createdAt: Date.now() }
}

/**
 * 解析工具参数 JSON。
 * 带首尾字符快路径：非 `{...}` / `[...]` 包裹时直接返回 undefined，流式半截参数零抛错。
 */
export function parseToolArgs<A = Record<string, unknown>>(raw: string | undefined): A | undefined {
  if (!raw) return undefined
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  const first = trimmed[0]
  const last = trimmed[trimmed.length - 1]
  if (!((first === '{' && last === '}') || (first === '[' && last === ']'))) {
    return undefined
  }
  return safeRun(() => JSON.parse(trimmed) as A)
}

/**
 * 解析工具结果：JSON 解析成功返回解析值，否则原样返回字符串。
 */
export function parseToolResult<R = unknown>(raw: string | undefined): R | undefined {
  if (raw === undefined) return undefined
  const trimmed = raw.trim()
  if (!trimmed) return raw as R
  try {
    return JSON.parse(trimmed) as R
  } catch {
    return raw as R
  }
}

/** 判断工具调用是否因用户中止而失败 */
export function isToolAborted(call: ChatToolCall): boolean {
  return call.status === 'error' && call.error === 'Aborted'
}

/** 将工具返回值序列化为字符串（用于回灌模型） */
export function serializeResult(result: unknown): string {
  if (typeof result === 'string') return result
  return safeRun(() => JSON.stringify(result) ?? 'null') ?? String(result)
}

function mergeOptionalCount(a?: number, b?: number): number | undefined {
  if (a == null && b == null) return undefined
  return (a ?? 0) + (b ?? 0)
}

/** 累加两次 usage；缓存字段只在至少一侧有值时保留 */
export function addTokenUsage(a: ChatTokenUsage, b: ChatTokenUsage): ChatTokenUsage {
  const usage: ChatTokenUsage = {
    promptTokens: a.promptTokens + b.promptTokens,
    completionTokens: a.completionTokens + b.completionTokens,
    totalTokens: a.totalTokens + b.totalTokens
  }
  const cacheHitTokens = mergeOptionalCount(a.cacheHitTokens, b.cacheHitTokens)
  if (cacheHitTokens != null) usage.cacheHitTokens = cacheHitTokens
  const cacheMissTokens = mergeOptionalCount(a.cacheMissTokens, b.cacheMissTokens)
  if (cacheMissTokens != null) usage.cacheMissTokens = cacheMissTokens
  const cacheCreationTokens = mergeOptionalCount(a.cacheCreationTokens, b.cacheCreationTokens)
  if (cacheCreationTokens != null) usage.cacheCreationTokens = cacheCreationTokens
  return usage
}

/** 判断片段是否为工具片段（类型收窄辅助） */
export function isToolPart(part: ChatMessagePart): part is ChatToolPart {
  return part.type === 'tool'
}
