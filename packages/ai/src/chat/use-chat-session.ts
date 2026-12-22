import type { Ref } from 'vue'

import type { AskQuestionItem } from '../tools/ask-question/types'
import { createFoldState, foldSessionEvent, type ChatFoldState } from './fold'
import type { ChatSessionEvent, ChatSessionTransport } from './session'
import type {
  ChatAssistantMessage,
  ChatInteraction,
  ChatJob,
  ChatMessage,
  ChatQueuedMessage,
  ChatTokenUsage
} from './types'

export interface SessionChatSurface {
  messages: Ref<ChatMessage[]>
  queue: Ref<ChatQueuedMessage[]>
  jobs: Ref<ChatJob[]>
  tokenUsage: Ref<ChatTokenUsage | null>
  lastRequestUsage: Ref<ChatTokenUsage | null>
  projections: Ref<Record<string, unknown>>
  title: Ref<string | null>
  running: Ref<boolean>
  pendingInteractions: Ref<ChatInteraction[]>
  questionCalls: Ref<Record<string, AskQuestionItem[]>>
  error: Ref<Error | null>
  onFinish?: (message: ChatAssistantMessage) => void
  onError?: (error: Error) => void
}

/**
 * session transport 的 open / fetchHistory / fold。
 * - 历史回放先在内存中将所有事件 fold 完毕，最后只做一次响应式同步；
 * - 实时 `assistant/chunk` 使用 requestAnimationFrame 合批，遇到任何非 chunk 事件先 flush 再 apply。
 */
export function createSessionRuntime(surface: SessionChatSurface) {
  let fold = createFoldState()
  let opened = false
  let lastSyncedError: ChatFoldState['error'] = null
  let pendingChunks: ChatSessionEvent[] = []
  let rafId: number | null = null

  const syncFold = (state: ChatFoldState) => {
    surface.messages.value = state.messages
    surface.queue.value = state.queue
    surface.jobs.value = state.jobs
    surface.tokenUsage.value = state.tokenUsage
    surface.lastRequestUsage.value = state.lastRequestUsage
    surface.projections.value = state.projections
    surface.title.value = state.title
    surface.running.value = state.running
    surface.pendingInteractions.value = state.pendingInteractions
    surface.questionCalls.value = state.questionCalls
    if (state.error !== lastSyncedError) {
      lastSyncedError = state.error
      surface.error.value = state.error ? new Error(state.error.message) : null
    }
  }

  const cancelScheduledFlush = () => {
    if (rafId != null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId)
    }
    rafId = null
  }

  const flushChunks = () => {
    cancelScheduledFlush()
    if (!pendingChunks.length) return
    const batch = pendingChunks
    pendingChunks = []
    for (const chunk of batch) {
      fold = foldSessionEvent(fold, chunk)
    }
    syncFold(fold)
  }

  const applyLive = (event: ChatSessionEvent, isDisposed: () => boolean) => {
    if (event.type === 'assistant/chunk' && typeof requestAnimationFrame === 'function') {
      pendingChunks.push(event)
      if (rafId == null) {
        rafId = requestAnimationFrame(() => {
          rafId = null
          if (!isDisposed()) flushChunks()
        })
      }
      return
    }

    // 任意非 chunk 事件到达前先 flush 挂起的 chunk，保持严格时序
    flushChunks()
    fold = foldSessionEvent(fold, event)
    syncFold(fold)

    if (event.type === 'error') {
      surface.onError?.(surface.error.value ?? new Error(event.message))
    } else if (event.type === 'finish') {
      for (let i = fold.messages.length - 1; i >= 0; i--) {
        const msg = fold.messages[i]
        if (msg?.role === 'assistant') {
          surface.onFinish?.(msg)
          break
        }
      }
    }
  }

  return {
    get opened() {
      return opened
    },
    attach(transport: ChatSessionTransport, onCleanup: (fn: () => void) => void) {
      // isServerTransport 只认 kind，不保证 open 存在
      if (typeof transport.open !== 'function') return
      cancelScheduledFlush()
      pendingChunks = []
      fold = createFoldState()
      lastSyncedError = null
      syncFold(fold)

      let disposed = false
      const isDisposed = () => disposed

      // 断线 ≠ 会话停止：不注册 onDisconnect 把 running 置 false，保持乐观等待重连补拉收敛
      const dispose = transport.open({
        onEvent(event) {
          if (!disposed) applyLive(event, isDisposed)
        }
      })
      opened = true

      onCleanup(() => {
        disposed = true
        opened = false
        cancelScheduledFlush()
        pendingChunks = []
        dispose()
      })

      void transport.fetchHistory().then(({ events }) => {
        if (disposed || !events.length) return
        // 历史回放在内存中全部 fold 完毕后只触发一次 syncFold
        flushChunks()
        for (const event of events) {
          fold = foldSessionEvent(fold, event)
        }
        syncFold(fold)
      })
    },
    resetLocal() {
      cancelScheduledFlush()
      pendingChunks = []
      fold = createFoldState()
      lastSyncedError = null
      syncFold(fold)
    }
  }
}
