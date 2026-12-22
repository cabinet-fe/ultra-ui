import { isObj } from '@cat-kit/core'

import type { AskQuestionItem } from '../tools/ask-question/types'
import { addTokenUsage, getMessageReasoning, getMessageText, uid } from './message-helpers'
import type { ChatSessionEvent } from './session'
import type {
  ChatAssistantMessage,
  ChatInteraction,
  ChatJob,
  ChatMessage,
  ChatMessagePart,
  ChatQueuedMessage,
  ChatReasoningPart,
  ChatTokenUsage,
  ChatToolCall,
  ChatToolPart,
  ChatUserMessage
} from './types'

function eventSeq(event: ChatSessionEvent): number | undefined {
  return 'seq' in event ? event.seq : undefined
}

/** 历史回放与实时 onEvent 共用的折叠状态 */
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

export function createFoldState(): ChatFoldState {
  return {
    lastSeq: null,
    messages: [],
    queue: [],
    jobs: [],
    tokenUsage: null,
    lastRequestUsage: null,
    projections: {},
    title: null,
    running: false,
    pendingInteractions: [],
    questionCalls: {},
    error: null
  }
}

function isTokenUsage(value: unknown): value is ChatTokenUsage {
  if (!isObj(value)) return false
  const usage = value as Partial<ChatTokenUsage>
  return (
    typeof usage.promptTokens === 'number' &&
    typeof usage.completionTokens === 'number' &&
    typeof usage.totalTokens === 'number'
  )
}

function replaceAt<T>(list: T[], idx: number, item: T): T[] {
  const next = list.slice()
  next[idx] = item
  return next
}

/** 封口指定片段列表中仍处于 streaming 的思考片段，并计算 durationMs */
function sealReasoningParts(parts: ChatMessagePart[], now: number): ChatMessagePart[] {
  let changed = false
  const next = parts.map((part) => {
    if (part.type === 'reasoning' && part.streaming) {
      changed = true
      const durationMs =
        part.durationMs ?? (part.startedAt != null ? Math.max(0, now - part.startedAt) : undefined)
      return { ...part, streaming: false, ...(durationMs != null ? { durationMs } : {}) }
    }
    return part
  })
  return changed ? next : parts
}

/** 从尾部向前查找当前轮次（不跨过 user 消息）中可挂载工具调用的助手消息索引 */
function findCurrentTurnAssistantIndex(messages: ChatMessage[], messageId?: string): number {
  if (messageId) {
    return messages.findIndex((m) => m.role === 'assistant' && m.id === messageId)
  }
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i]!
    if (m.role === 'user') break
    if (m.role === 'assistant') return i
  }
  return -1
}

/** 按 callId 查找其所在的助手消息与 part 索引 */
function findToolCallLocation(
  messages: ChatMessage[],
  callId: string
): { msgIndex: number; partIndex: number } | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i]!
    if (m.role !== 'assistant') continue
    const partIndex = m.parts.findIndex((p) => p.type === 'tool' && p.toolCall.id === callId)
    if (partIndex >= 0) return { msgIndex: i, partIndex }
  }
  return null
}

function updateToolCall(
  messages: ChatMessage[],
  callId: string,
  updater: (call: ChatToolCall) => ChatToolCall
): ChatMessage[] {
  const loc = findToolCallLocation(messages, callId)
  if (!loc) return messages
  const msg = messages[loc.msgIndex] as ChatAssistantMessage
  const part = msg.parts[loc.partIndex] as ChatToolPart
  const updatedCall = updater(part.toolCall)
  const nextParts = replaceAt(msg.parts, loc.partIndex, { ...part, toolCall: updatedCall })
  return replaceAt(messages, loc.msgIndex, { ...msg, parts: nextParts })
}

function upsertToolCallInTurn(
  messages: ChatMessage[],
  messageId: string | undefined,
  callId: string,
  now: number,
  createCall: () => ChatToolCall,
  updateCall: (existing: ChatToolCall) => ChatToolCall
): ChatMessage[] {
  const existingLoc = findToolCallLocation(messages, callId)
  if (existingLoc) {
    const msg = messages[existingLoc.msgIndex] as ChatAssistantMessage
    const sealed = sealReasoningParts(msg.parts, now)
    const part = sealed[existingLoc.partIndex] as ChatToolPart
    const nextParts = replaceAt(sealed, existingLoc.partIndex, {
      ...part,
      toolCall: updateCall(part.toolCall)
    })
    return replaceAt(messages, existingLoc.msgIndex, { ...msg, parts: nextParts })
  }

  const idx = findCurrentTurnAssistantIndex(messages, messageId)
  const newPart: ChatToolPart = { type: 'tool', id: callId, toolCall: createCall() }
  if (idx < 0) {
    const assistant: ChatAssistantMessage = {
      id: messageId ?? uid(),
      role: 'assistant',
      parts: [newPart],
      status: 'streaming',
      createdAt: now
    }
    return [...messages, assistant]
  }
  const target = messages[idx] as ChatAssistantMessage
  const sealed = sealReasoningParts(target.parts, now)
  return replaceAt(messages, idx, { ...target, parts: [...sealed, newPart] })
}

/** 将平面 toolCalls 合并进已有 parts（按 id 原位更新，新增的追加在尾部） */
function mergeToolCallsIntoParts(
  parts: ChatMessagePart[],
  incoming: ChatToolCall[] | undefined
): ChatMessagePart[] {
  if (!incoming?.length) return parts
  const incomingById = new Map(incoming.map((c) => [c.id, c]))
  const seen = new Set<string>()
  const next = parts.map((part) => {
    if (part.type !== 'tool') return part
    const hit = incomingById.get(part.toolCall.id)
    if (!hit) return part
    seen.add(part.toolCall.id)
    return {
      ...part,
      toolCall: {
        ...part.toolCall,
        ...hit,
        startedAt: hit.startedAt ?? part.toolCall.startedAt,
        durationMs: hit.durationMs ?? part.toolCall.durationMs
      }
    }
  })
  for (const call of incoming) {
    if (!seen.has(call.id)) {
      next.push({ type: 'tool', id: call.id, toolCall: call })
    }
  }
  return next
}

function updateTextInParts(
  parts: ChatMessagePart[],
  messageId: string,
  text: string
): ChatMessagePart[] {
  const existingText = parts
    .filter((p): p is Extract<ChatMessagePart, { type: 'text' }> => p.type === 'text')
    .map((p) => p.text)
    .join('')
  if (existingText === text) return parts

  const textIndices: number[] = []
  for (let i = 0; i < parts.length; i++) {
    if (parts[i]!.type === 'text') textIndices.push(i)
  }

  if (textIndices.length === 0) {
    if (!text) return parts
    return [...parts, { type: 'text', id: `${messageId}:text`, text }]
  }

  if (textIndices.length === 1) {
    const idx = textIndices[0]!
    if (!text) {
      return parts.filter((_, i) => i !== idx)
    }
    const prev = parts[idx] as Extract<ChatMessagePart, { type: 'text' }>
    return replaceAt(parts, idx, { ...prev, text })
  }

  // 多段 text part：若传入文本更长且以已有文本为前缀，把增量追加到最后一段
  if (text.startsWith(existingText)) {
    const lastIdx = textIndices[textIndices.length - 1]!
    const prev = parts[lastIdx] as Extract<ChatMessagePart, { type: 'text' }>
    return replaceAt(parts, lastIdx, { ...prev, text: prev.text + text.slice(existingText.length) })
  }

  // 兜底：保留非 text 片段，用单段最终文本替代最后一段位置
  const firstIdx = textIndices[0]!
  const withoutTexts: ChatMessagePart[] = parts.filter((p) => p.type !== 'text')
  if (!text) return withoutTexts
  const insertAt = Math.min(firstIdx, withoutTexts.length)
  withoutTexts.splice(insertAt, 0, { type: 'text', id: `${messageId}:text`, text })
  return withoutTexts
}

function updateReasoningInParts(
  parts: ChatMessagePart[],
  messageId: string,
  reasoning: string,
  streaming: boolean
): ChatMessagePart[] {
  const existingReasoning = parts
    .filter((p): p is ChatReasoningPart => p.type === 'reasoning')
    .map((p) => p.text)
    .join('')
  if (existingReasoning === reasoning) return parts

  const lastIdx = parts.findLastIndex((p) => p.type === 'reasoning')
  if (lastIdx >= 0) {
    const prev = parts[lastIdx] as ChatReasoningPart
    return replaceAt(parts, lastIdx, { ...prev, text: reasoning })
  }
  if (!reasoning) return parts
  return [{ type: 'reasoning', id: `${messageId}:reasoning`, text: reasoning, streaming }, ...parts]
}

function buildFreshParts(
  messageId: string,
  content: string | undefined,
  reasoning: string | undefined,
  toolCalls: ChatToolCall[] | undefined
): ChatMessagePart[] {
  const parts: ChatMessagePart[] = []
  if (reasoning) {
    parts.push({
      type: 'reasoning',
      id: `${messageId}:reasoning`,
      text: reasoning,
      streaming: false
    })
  }
  if (content) {
    parts.push({ type: 'text', id: `${messageId}:text`, text: content })
  }
  if (toolCalls?.length) {
    for (const call of toolCalls) {
      parts.push({ type: 'tool', id: call.id, toolCall: call })
    }
  }
  return parts
}

/** 终态收尾：把所有仍在 streaming 的助手消息封口并置为目标终态 */
function settleStreamingAssistants(
  messages: ChatMessage[],
  status: 'done' | 'error',
  now: number,
  errorMessage?: string
): ChatMessage[] {
  let changed = false
  const next = messages.map((msg) => {
    if (msg.role !== 'assistant' || msg.status !== 'streaming') return msg
    changed = true
    const parts = sealReasoningParts(msg.parts, now)
    const durationMs =
      msg.durationMs ?? (msg.createdAt != null ? Math.max(0, now - msg.createdAt) : undefined)
    return {
      ...msg,
      parts,
      status,
      ...(durationMs != null ? { durationMs } : {}),
      ...(status === 'error' && errorMessage && !msg.error ? { error: errorMessage } : {})
    }
  })
  return changed ? next : messages
}

/**
 * 纯函数 fold：历史回放与实时 onEvent 走同一套。
 * 后到的更小/重复 seq 不覆盖已应用事件。
 * 只克隆发生变更的顶层字段，避免 chunk 高频触发时无意义复制 projections 等引用。
 */
export function foldSessionEvent(state: ChatFoldState, event: ChatSessionEvent): ChatFoldState {
  const seq = eventSeq(event)
  if (seq != null && state.lastSeq != null && seq <= state.lastSeq) return state

  const nextSeq = seq ?? state.lastSeq
  const now = Date.now()

  switch (event.type) {
    case 'user/message': {
      if (state.messages.some((m) => m.id === event.messageId)) {
        return nextSeq === state.lastSeq ? state : { ...state, lastSeq: nextSeq }
      }
      const userMessage: ChatUserMessage = {
        id: event.messageId,
        role: 'user',
        content: event.content
      }
      if (event.attachments?.length) userMessage.attachments = event.attachments
      return { ...state, lastSeq: nextSeq, messages: [...state.messages, userMessage] }
    }

    case 'assistant/chunk': {
      const idx = state.messages.findIndex((m) => m.id === event.messageId)
      const existing = idx >= 0 ? (state.messages[idx] as ChatAssistantMessage) : undefined
      let parts: ChatMessagePart[] = existing ? existing.parts.slice() : []

      if (event.reasoningDelta) {
        const lastPart = parts[parts.length - 1]
        if (lastPart?.type === 'reasoning' && lastPart.streaming) {
          parts[parts.length - 1] = { ...lastPart, text: lastPart.text + event.reasoningDelta }
        } else {
          parts.push({
            type: 'reasoning',
            id: uid(),
            text: event.reasoningDelta,
            streaming: true,
            startedAt: now
          })
        }
      }

      if (event.delta) {
        parts = sealReasoningParts(parts, now)
        const lastPart = parts[parts.length - 1]
        if (lastPart?.type === 'text') {
          parts[parts.length - 1] = { ...lastPart, text: lastPart.text + event.delta }
        } else {
          parts.push({ type: 'text', id: uid(), text: event.delta })
        }
      }

      const updated: ChatAssistantMessage = existing
        ? { ...existing, status: 'streaming', parts }
        : { id: event.messageId, role: 'assistant', parts, status: 'streaming', createdAt: now }

      const messages =
        idx >= 0 ? replaceAt(state.messages, idx, updated) : [...state.messages, updated]
      return { ...state, lastSeq: nextSeq, messages }
    }

    case 'assistant/message': {
      const idx = state.messages.findIndex((m) => m.id === event.messageId)
      const current = idx >= 0 ? (state.messages[idx] as ChatAssistantMessage) : undefined

      if (event.history && current && current.status === 'streaming') {
        // 历史快照命中直播流式中的消息：快照可能落后（甚至为空），不能降级为 done
        // 或用更短内容覆盖；直播 durable 帧始终是状态权威。
        let parts = current.parts
        if (event.parts) {
          const incomingTextLen = event.parts
            .filter((p): p is Extract<ChatMessagePart, { type: 'text' }> => p.type === 'text')
            .reduce((acc, p) => acc + p.text.length, 0)
          const currentTextLen = getMessageText(current).length
          if (incomingTextLen > currentTextLen || event.parts.length > current.parts.length) {
            parts = event.parts
          }
        } else {
          if (event.content && event.content.length > getMessageText(current).length) {
            parts = updateTextInParts(parts, event.messageId, event.content)
          }
          if (event.reasoning && event.reasoning.length > getMessageReasoning(current).length) {
            parts = updateReasoningInParts(parts, event.messageId, event.reasoning, true)
          }
          parts = mergeToolCallsIntoParts(parts, event.toolCalls)
        }
        const updated: ChatAssistantMessage = { ...current, parts }
        return { ...state, lastSeq: nextSeq, messages: replaceAt(state.messages, idx, updated) }
      }

      let parts: ChatMessagePart[]
      if (event.parts) {
        parts = sealReasoningParts(event.parts, now)
      } else if (current) {
        parts = sealReasoningParts(current.parts, now)
        if (event.reasoning !== undefined) {
          parts = updateReasoningInParts(parts, event.messageId, event.reasoning, false)
        }
        if (event.content !== undefined) {
          parts = updateTextInParts(parts, event.messageId, event.content)
        }
        parts = mergeToolCallsIntoParts(parts, event.toolCalls)
      } else {
        parts = buildFreshParts(event.messageId, event.content, event.reasoning, event.toolCalls)
      }

      const durationMs =
        current?.durationMs ??
        (current?.createdAt != null ? Math.max(0, now - current.createdAt) : undefined)
      const finalized: ChatAssistantMessage = {
        ...(current ?? { id: event.messageId, role: 'assistant' as const }),
        parts,
        status: 'done',
        ...(durationMs != null ? { durationMs } : {})
      }

      const messages =
        idx >= 0 ? replaceAt(state.messages, idx, finalized) : [...state.messages, finalized]
      return { ...state, lastSeq: nextSeq, messages }
    }

    case 'tool/call-delta': {
      const messages = upsertToolCallInTurn(
        state.messages,
        event.messageId,
        event.callId,
        now,
        () => ({
          id: event.callId,
          name: event.name ?? '',
          arguments: event.argumentsDelta,
          status: 'streaming',
          startedAt: now
        }),
        (existing) => ({
          ...existing,
          name: event.name || existing.name,
          arguments: existing.arguments + event.argumentsDelta
        })
      )
      return { ...state, lastSeq: nextSeq, messages }
    }

    case 'tool/call': {
      const messages = upsertToolCallInTurn(
        state.messages,
        event.messageId,
        event.callId,
        now,
        () => ({
          id: event.callId,
          name: event.name,
          arguments: event.arguments,
          status: 'pending',
          startedAt: now,
          ...(event.view !== undefined ? { view: event.view } : {})
        }),
        (existing) => ({
          ...existing,
          name: event.name,
          arguments: event.arguments,
          status: 'pending',
          ...(event.view !== undefined ? { view: event.view } : {})
        })
      )
      return { ...state, lastSeq: nextSeq, messages }
    }

    case 'tool/result': {
      const messages = updateToolCall(state.messages, event.callId, (call) => {
        const durationMs =
          call.durationMs ??
          (call.startedAt != null ? Math.max(0, now - call.startedAt) : undefined)
        return {
          ...call,
          status: event.status,
          ...(event.result !== undefined ? { result: event.result } : {}),
          ...(event.error !== undefined ? { error: event.error } : {}),
          ...(event.view !== undefined ? { view: event.view } : {}),
          ...(durationMs != null ? { durationMs } : {})
        }
      })
      return { ...state, lastSeq: nextSeq, messages }
    }

    case 'queue/snapshot': {
      return { ...state, lastSeq: nextSeq, queue: event.items.slice() }
    }

    case 'jobs/snapshot': {
      return { ...state, lastSeq: nextSeq, jobs: event.jobs.slice() }
    }

    case 'projection': {
      if (event.key === 'tokenUsage' && isTokenUsage(event.value)) {
        return {
          ...state,
          lastSeq: nextSeq,
          tokenUsage: state.tokenUsage ? addTokenUsage(state.tokenUsage, event.value) : event.value
        }
      }
      if (event.key === 'lastRequestUsage' && isTokenUsage(event.value)) {
        return { ...state, lastSeq: nextSeq, lastRequestUsage: event.value }
      }
      if (event.key === 'title' && typeof event.value === 'string') {
        return { ...state, lastSeq: nextSeq, title: event.value }
      }
      return {
        ...state,
        lastSeq: nextSeq,
        projections: { ...state.projections, [event.key]: event.value }
      }
    }

    case 'running': {
      return { ...state, lastSeq: nextSeq, running: event.running }
    }

    case 'finish': {
      return {
        ...state,
        lastSeq: nextSeq,
        running: false,
        messages: settleStreamingAssistants(state.messages, 'done', now)
      }
    }

    case 'error': {
      return {
        ...state,
        lastSeq: nextSeq,
        running: false,
        messages: settleStreamingAssistants(state.messages, 'error', now, event.message),
        error: { code: event.code, message: event.message }
      }
    }

    case 'approval/requested': {
      const messages = event.callId
        ? updateToolCall(state.messages, event.callId, (call) => ({
            ...call,
            status: 'awaiting-confirm'
          }))
        : state.messages
      const interaction: ChatInteraction = {
        id: event.rpcId,
        kind: 'approval',
        callId: event.callId,
        payload: {
          approvalId: event.approvalId,
          toolName: event.toolName,
          callId: event.callId,
          reason: event.reason
        }
      }
      const pendingInteractions = state.pendingInteractions.some((i) => i.id === interaction.id)
        ? state.pendingInteractions
        : [...state.pendingInteractions, interaction]
      return { ...state, lastSeq: nextSeq, messages, pendingInteractions }
    }

    case 'approval/resolved': {
      const hit = state.pendingInteractions.find(
        (i) => i.kind === 'approval' && i.payload.approvalId === event.approvalId
      )
      const pendingInteractions = state.pendingInteractions.filter(
        (i) => !(i.kind === 'approval' && i.payload.approvalId === event.approvalId)
      )
      let messages = state.messages
      if (hit?.callId) {
        if (event.outcome === 'rejected') {
          messages = updateToolCall(messages, hit.callId, (call) => ({
            ...call,
            status: 'rejected'
          }))
        } else if (event.outcome === 'cancelled') {
          messages = updateToolCall(messages, hit.callId, (call) =>
            call.status === 'awaiting-confirm'
              ? { ...call, status: 'error', error: '已取消' }
              : call
          )
        }
      }
      return { ...state, lastSeq: nextSeq, messages, pendingInteractions }
    }

    case 'question/requested': {
      const interaction: ChatInteraction = {
        id: event.rpcId,
        kind: 'question',
        callId: event.callId,
        payload: { questions: event.questions, callId: event.callId }
      }
      const pendingInteractions = [
        ...state.pendingInteractions.filter((i) => i.id !== interaction.id),
        interaction
      ]
      const questionCalls = event.callId
        ? { ...state.questionCalls, [event.callId]: event.questions }
        : state.questionCalls
      return { ...state, lastSeq: nextSeq, pendingInteractions, questionCalls }
    }

    case 'question/resolved': {
      const hit = state.pendingInteractions.find(
        (i) => i.kind === 'question' && i.id === event.questionRpcId
      )
      const pendingInteractions = state.pendingInteractions.filter(
        (i) => !(i.kind === 'question' && i.id === event.questionRpcId)
      )
      let messages = state.messages
      if (hit?.callId && event.outcome === 'cancelled') {
        const loc = findToolCallLocation(messages, hit.callId)
        if (loc) {
          const msg = messages[loc.msgIndex] as ChatAssistantMessage
          const call = (msg.parts[loc.partIndex] as ChatToolPart).toolCall
          if (
            call.status === 'streaming' ||
            call.status === 'pending' ||
            call.status === 'running' ||
            call.status === 'awaiting-confirm'
          ) {
            messages = updateToolCall(messages, hit.callId, (c) => ({
              ...c,
              status: 'error',
              error: '已取消'
            }))
          }
        }
      }
      return { ...state, lastSeq: nextSeq, messages, pendingInteractions }
    }
  }
}
