import type { AskQuestionItem } from '../tools/ask-question/types'
import type {
  ChatAttachment,
  ChatJob,
  ChatMessagePart,
  ChatQueuedMessage,
  ChatToolCall
} from './types'

/** 审批结果的收窄枚举 */
export type ChatApprovalOutcome = 'approved' | 'rejected' | 'cancelled'

/** 历史拉取参数（beforeSeq 用于向前翻页，afterSeq 用于断线补拉） */
export interface ChatFetchHistoryOptions {
  beforeSeq?: number
  afterSeq?: number
}

/** 归一化后的服务端会话事件（协议无关）。
 * seq 为持久帧序号：瞬态/历史回放事件省略（不参与乱序门），durable 终态事件携带。 */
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
      /** v3 有序内容片段（优先使用） */
      parts?: ChatMessagePart[]
      /** 兼容非分片协议的平面字段（无 parts 时转为有序 parts） */
      content?: string
      reasoning?: string
      toolCalls?: ChatToolCall[]
      /**
       * 历史回放（REST 拉取/断线补拉）来源标记。
       * 历史快照可能落后于直播流：fold 对流式中的消息不降级为 done、不用更短的
       * 快照覆盖内容；直播（durable 终态帧）始终是状态权威。
       */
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

/** 会话操作公共接口（Transport 与 Adapter 共享） */
export interface ChatSessionOperations {
  send(content: string, attachments?: ChatAttachment[]): Promise<void>
  cancel(): Promise<void>
  respond(rpcId: string, ok: boolean, value?: unknown): Promise<void>
  fetchHistory(
    options?: ChatFetchHistoryOptions
  ): Promise<{ events: ChatSessionEvent[]; hasMore: boolean }>
  selectModel(provider: string, model: string): Promise<void>
}

/** 服务端会话 transport：对象形态，与函数型 ChatTransport 互斥 */
export interface ChatSessionTransport extends ChatSessionOperations {
  readonly kind: 'session'
  open(handlers: { onEvent(event: ChatSessionEvent): void; onDisconnect?(): void }): () => void
}

/**
 * 协议翻译层：订阅事件流、把动作打到远端、拉历史。
 * 时序校验 / dispose / 断线补拉 / in-flight 去重由 createServerTransport 完成。
 */
export interface ChatSessionAdapter extends ChatSessionOperations {
  subscribe(handlers: { onEvent(event: ChatSessionEvent): void; onDisconnect?(): void }): () => void
}

function eventSeq(event: ChatSessionEvent): number | undefined {
  return 'seq' in event ? event.seq : undefined
}

/** 仅带 kind: 'session' 的对象为 true；函数 / null / 无 kind 均为 false */
export function isServerTransport(t: unknown): t is ChatSessionTransport {
  return typeof t === 'object' && t !== null && (t as { kind?: unknown }).kind === 'session'
}

function runExclusive(gate: { busy: boolean }, action: () => Promise<void>): Promise<void> {
  if (gate.busy) return Promise.resolve()
  gate.busy = true
  return action().finally(() => {
    gate.busy = false
  })
}

interface SessionCursor {
  lastSeq: number | undefined
}

/**
 * 用 adapter 包出 ChatSessionTransport。
 * 包内完成每次 open 独立的 seq 校验、disposer、断线补拉、动作 in-flight 去重：
 * - `send` / `cancel`：同动作忙碌期间忽略重复调用；
 * - `respond`：按 `rpcId` 独立去重，不丢弃并发审批/提问响应；
 * - `selectModel`：latest-wins，忙碌期间记下最新目标模型，完成后立即补发一次。
 */
export function createServerTransport(adapter: ChatSessionAdapter): ChatSessionTransport {
  const sendGate = { busy: false }
  const cancelGate = { busy: false }
  const inFlightResponds = new Map<string, Promise<void>>()

  let activeCursor: SessionCursor | null = null

  let selectingModel = false
  let pendingModel: { provider: string; model: string } | null = null
  let pendingModelWaiters: Array<{ resolve: () => void; reject: (err: unknown) => void }> = []

  const drainPendingModel = () => {
    if (!pendingModel) {
      selectingModel = false
      return
    }
    const target = pendingModel
    const waiters = pendingModelWaiters
    pendingModel = null
    pendingModelWaiters = []
    Promise.resolve(adapter.selectModel(target.provider, target.model)).then(
      () => {
        for (const w of waiters) w.resolve()
        drainPendingModel()
      },
      (err) => {
        for (const w of waiters) w.reject(err)
        drainPendingModel()
      }
    )
  }

  const deliver = (
    cursor: SessionCursor,
    event: ChatSessionEvent,
    onEvent: (e: ChatSessionEvent) => void
  ) => {
    const seq = eventSeq(event)
    if (seq != null && cursor.lastSeq != null && seq <= cursor.lastSeq) {
      console.warn(`[ChatSessionTransport] 丢弃乱序事件 seq=${seq} lastSeq=${cursor.lastSeq}`)
      return
    }
    if (seq != null) cursor.lastSeq = seq
    onEvent(event)
  }

  return {
    kind: 'session',
    open(handlers) {
      let disposed = false
      const cursor: SessionCursor = { lastSeq: undefined }
      activeCursor = cursor

      const unsubscribe = adapter.subscribe({
        onEvent(event) {
          if (!disposed) deliver(cursor, event, handlers.onEvent)
        },
        onDisconnect() {
          if (disposed) return
          const opts: ChatFetchHistoryOptions | undefined =
            cursor.lastSeq != null ? { afterSeq: cursor.lastSeq } : undefined
          void adapter.fetchHistory(opts).then(
            ({ events }) => {
              if (disposed) return
              for (const event of events) deliver(cursor, event, handlers.onEvent)
              handlers.onDisconnect?.()
            },
            () => {
              if (!disposed) handlers.onDisconnect?.()
            }
          )
        }
      })

      return () => {
        disposed = true
        if (activeCursor === cursor) activeCursor = null
        unsubscribe()
      }
    },
    send(content, attachments) {
      return runExclusive(sendGate, () => adapter.send(content, attachments))
    },
    cancel() {
      return runExclusive(cancelGate, () => adapter.cancel())
    },
    respond(rpcId, ok, value) {
      const existing = inFlightResponds.get(rpcId)
      if (existing) return existing
      const promise = Promise.resolve(adapter.respond(rpcId, ok, value)).finally(() => {
        inFlightResponds.delete(rpcId)
      })
      inFlightResponds.set(rpcId, promise)
      return promise
    },
    async fetchHistory(options) {
      const result = await adapter.fetchHistory(options)
      // 把初始历史或增量补拉中的最大 seq 纳入当前活跃 session 的游标管理
      if (activeCursor && options?.beforeSeq == null) {
        for (const event of result.events) {
          const seq = eventSeq(event)
          if (seq != null && (activeCursor.lastSeq == null || seq > activeCursor.lastSeq)) {
            activeCursor.lastSeq = seq
          }
        }
      }
      return result
    },
    selectModel(provider, model) {
      if (selectingModel) {
        pendingModel = { provider, model }
        return new Promise<void>((resolve, reject) => {
          pendingModelWaiters.push({ resolve, reject })
        })
      }
      selectingModel = true
      return Promise.resolve(adapter.selectModel(provider, model)).finally(() => {
        drainPendingModel()
      })
    }
  }
}
