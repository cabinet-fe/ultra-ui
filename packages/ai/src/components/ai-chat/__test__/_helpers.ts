import { vi } from 'vite-plus/test'
import { createApp, h, nextTick, ref, type Component, type Ref } from 'vue'

import {
  createServerTransport,
  type ChatSessionAdapter,
  type ChatSessionEvent,
  type ChatSessionTransport
} from '../../../chat/session'
import type {
  ChatAssistantMessage,
  ChatAttachment,
  ChatMessage,
  ChatToolCall,
  ChatUserMessage
} from '../../../chat/types'
import type { ChatModelOption } from '../../../providers'
import type { AiChatExposed, AiChatProps } from '../../../types'
import UAiChat from '../ai-chat.vue'

export interface MountAiChatOptions {
  transport: AiChatProps['transport']
  tools?: AiChatProps['tools']
  builtinTools?: AiChatProps['builtinTools']
  systemPrompt?: string
  maxToolRounds?: number
  welcome?: string | string[]
  placeholder?: string
  models?: ChatModelOption[]
  model?: Ref<string | undefined> | string
  reasoningLevel?: Ref<string | undefined> | string
  tokenUsageDetail?: boolean
  messages?: Ref<ChatMessage[]> | ChatMessage[]
  toolIcons?: Record<string, Component>
  toolIconMatcher?: (name: string) => Component | undefined
  clearable?: boolean
  readonly?: boolean
  locale?: AiChatProps['locale']
  onSend?: (message: ChatUserMessage) => void
  onFinish?: (message: ChatAssistantMessage) => void
  onError?: (error: Error) => void
  onToolCall?: (toolCall: ChatToolCall) => void
  slots?: Record<string, (scope: any) => any>
}

export interface MountedAiChat {
  host: HTMLDivElement
  chat: Ref<AiChatExposed | undefined>
  unmount: () => void
}

const activeCleanups = new Set<() => void>()

export function cleanupMountedChats() {
  for (const cleanup of Array.from(activeCleanups)) {
    cleanup()
  }
  activeCleanups.clear()
}

export function mountAiChat(options: MountAiChatOptions): MountedAiChat {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const chatRef = ref<AiChatExposed>()

  const isRefLike = <T>(val: unknown): val is Ref<T> =>
    typeof val === 'object' && val !== null && '__v_isRef' in val

  const messagesRef = isRefLike<ChatMessage[]>(options.messages) ? options.messages : undefined
  const modelRef = isRefLike<string | undefined>(options.model) ? options.model : undefined
  const reasoningRef = isRefLike<string | undefined>(options.reasoningLevel)
    ? options.reasoningLevel
    : undefined

  const app = createApp({
    render() {
      const props: Record<string, unknown> = {
        ref: chatRef,
        transport: options.transport,
        tools: options.tools,
        builtinTools: options.builtinTools,
        systemPrompt: options.systemPrompt,
        maxToolRounds: options.maxToolRounds,
        welcome: options.welcome,
        placeholder: options.placeholder,
        models: options.models,
        tokenUsageDetail: options.tokenUsageDetail,
        toolIcons: options.toolIcons,
        toolIconMatcher: options.toolIconMatcher,
        clearable: options.clearable,
        readonly: options.readonly,
        locale: options.locale,
        onSend: options.onSend,
        onFinish: options.onFinish,
        onError: options.onError,
        'onTool-call': options.onToolCall
      }

      if (messagesRef) {
        props.messages = messagesRef.value
        props['onUpdate:messages'] = (next: ChatMessage[]) => {
          messagesRef.value = next
        }
      } else if (options.messages) {
        props.messages = options.messages
      }

      if (modelRef) {
        props.model = modelRef.value
        props['onUpdate:model'] = (next: string | undefined) => {
          modelRef.value = next
        }
      } else if (options.model !== undefined) {
        props.model = options.model
      }

      if (reasoningRef) {
        props.reasoningLevel = reasoningRef.value
        props['onUpdate:reasoningLevel'] = (next: string | undefined) => {
          reasoningRef.value = next
        }
      } else if (options.reasoningLevel !== undefined) {
        props.reasoningLevel = options.reasoningLevel
      }

      return h(UAiChat, props, options.slots)
    }
  })

  app.mount(host)

  let unmounted = false
  const unmount = () => {
    if (unmounted) return
    unmounted = true
    activeCleanups.delete(unmount)
    app.unmount()
    host.remove()
  }
  activeCleanups.add(unmount)

  return { host, chat: chatRef, unmount }
}

export interface Deferred<T = void> {
  promise: Promise<T>
  resolve: (value: T | PromiseLike<T>) => void
  reject: (reason?: unknown) => void
}

export function createDeferred<T = void>(): Deferred<T> {
  let resolve!: (value: T | PromiseLike<T>) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

export interface MockSessionController {
  transport: ChatSessionTransport
  emit: (event: ChatSessionEvent) => void
  disconnect: () => void
  sendSpy: ReturnType<
    typeof vi.fn<(content: string, attachments?: ChatAttachment[]) => Promise<void>>
  >
  cancelSpy: ReturnType<typeof vi.fn<() => Promise<void>>>
  respondSpy: ReturnType<
    typeof vi.fn<(rpcId: string, ok: boolean, value?: unknown) => Promise<void>>
  >
  fetchHistorySpy: ReturnType<
    typeof vi.fn<
      (options?: {
        beforeSeq?: number
        afterSeq?: number
      }) => Promise<{ events: ChatSessionEvent[]; hasMore: boolean }>
    >
  >
  selectModelSpy: ReturnType<typeof vi.fn<(provider: string, model: string) => Promise<void>>>
  unsubscribeSpy: ReturnType<typeof vi.fn<() => void>>
}

export function createMockSession(initialHistory: ChatSessionEvent[] = []): MockSessionController {
  let handlers: { onEvent(event: ChatSessionEvent): void; onDisconnect?(): void } | null = null
  const unsubscribeSpy = vi.fn()
  const sendSpy = vi.fn(async (_content: string, _attachments?: ChatAttachment[]) => {})
  const cancelSpy = vi.fn(async () => {})
  const respondSpy = vi.fn(async (_rpcId: string, _ok: boolean, _value?: unknown) => {})
  const fetchHistorySpy = vi.fn(async () => ({ events: initialHistory, hasMore: false }))
  const selectModelSpy = vi.fn(async (_provider: string, _model: string) => {})

  const adapter: ChatSessionAdapter = {
    subscribe(h) {
      handlers = h
      return () => {
        handlers = null
        unsubscribeSpy()
      }
    },
    send: sendSpy,
    cancel: cancelSpy,
    respond: respondSpy,
    fetchHistory: fetchHistorySpy,
    selectModel: selectModelSpy
  }

  return {
    transport: createServerTransport(adapter),
    emit(event) {
      handlers?.onEvent(event)
    },
    disconnect() {
      handlers?.onDisconnect?.()
    },
    sendSpy,
    cancelSpy,
    respondSpy,
    fetchHistorySpy,
    selectModelSpy,
    unsubscribeSpy
  }
}

export const click = (el: Element) => {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true }))
}

export async function typeIntoComposer(host: HTMLElement, text: string) {
  const textarea = host.querySelector<HTMLTextAreaElement>('.u-ai-composer__input')!
  textarea.value = text
  textarea.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  return textarea
}

export async function submitComposer(host: HTMLElement, text: string) {
  const textarea = await typeIntoComposer(host, text)
  textarea.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  await nextTick()
}

export async function expandStepGroup(host: HTMLElement) {
  await vi.waitFor(() => {
    if (!host.querySelector('.u-ai-step-group__bar')) {
      throw new Error('step group bar not mounted')
    }
  })
  const bar = host.querySelector<HTMLElement>('.u-ai-step-group__bar')!
  if (bar.getAttribute('aria-expanded') !== 'true') {
    bar.click()
    await nextTick()
  }
}

/** DOM 顺序断言：b 是否渲染在 a 之后 */
export const isAfter = (a: Element, b: Element) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
