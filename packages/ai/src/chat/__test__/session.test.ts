import { describe, expect, it, vi } from 'vite-plus/test'

import { createFoldState, foldSessionEvent } from '../fold'
import * as chat from '../index'
import {
  createServerTransport,
  isServerTransport,
  type ChatSessionAdapter,
  type ChatSessionEvent
} from '../session'

function createFakeAdapter(options?: {
  catchUp?: ChatSessionEvent[]
}): ChatSessionAdapter & {
  emit: (event: ChatSessionEvent) => void
  disconnect: () => void
  unsubscribed: () => boolean
} {
  let listener: { onEvent(event: ChatSessionEvent): void; onDisconnect?(): void } | undefined
  let unsubscribed = false

  const adapter: ChatSessionAdapter = {
    subscribe(handlers) {
      listener = handlers
      return () => {
        unsubscribed = true
        listener = undefined
      }
    },
    send: vi.fn(async () => {}),
    cancel: vi.fn(async () => {}),
    respond: vi.fn(async () => {}),
    fetchHistory: vi.fn(async () => ({ events: options?.catchUp ?? [], hasMore: false })),
    selectModel: vi.fn(async () => {})
  }

  return Object.assign(adapter, {
    emit(event: ChatSessionEvent) {
      listener?.onEvent(event)
    },
    disconnect() {
      listener?.onDisconnect?.()
    },
    unsubscribed: () => unsubscribed
  })
}

describe('isServerTransport', () => {
  it('仅对 kind: session 的对象为 true', () => {
    const transport = createServerTransport(createFakeAdapter())
    expect(transport.kind).toBe('session')
    expect(isServerTransport(transport)).toBe(true)
    expect(isServerTransport({ kind: 'session' })).toBe(true)
    expect(isServerTransport(() => {})).toBe(false)
    expect(isServerTransport(null)).toBe(false)
    expect(isServerTransport(undefined)).toBe(false)
    expect(isServerTransport({})).toBe(false)
    expect(isServerTransport({ kind: 'client' })).toBe(false)
  })
})

describe('createServerTransport', () => {
  it('主入口导出核心符号且不导出 createBedrockTransport', () => {
    expect(chat.createServerTransport).toBeTypeOf('function')
    expect(chat.isServerTransport).toBeTypeOf('function')
    expect(chat.foldSessionEvent).toBeTypeOf('function')
    expect(chat.createFoldState).toBeTypeOf('function')
    expect('createBedrockTransport' in chat).toBe(false)
  })

  it('后到的更小 seq 丢弃且 console.warn，不打乱已折叠状态', () => {
    const adapter = createFakeAdapter()
    const transport = createServerTransport(adapter)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    let state = createFoldState()
    transport.open({
      onEvent(event) {
        state = foldSessionEvent(state, event)
      }
    })

    adapter.emit({ type: 'user/message', messageId: 'u2', seq: 2, content: '先到' })
    adapter.emit({ type: 'user/message', messageId: 'u1', seq: 1, content: '乱序' })

    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.[0]).toMatch(/丢弃乱序事件/)
    expect(state.messages).toHaveLength(1)
    expect(state.messages[0]).toMatchObject({ id: 'u2', content: '先到' })
    warn.mockRestore()
  })

  it('每次 open 拥有独立的局部 lastSeq，复用 transport 互不污染；初始 fetchHistory 的 seq 纳入管理', async () => {
    const adapter = createFakeAdapter({
      catchUp: [{ type: 'user/message', messageId: 'h5', seq: 5, content: '历史' }]
    })
    const transport = createServerTransport(adapter)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const events1: ChatSessionEvent[] = []
    const dispose1 = transport.open({ onEvent: (e) => events1.push(e) })
    await transport.fetchHistory()
    // 初始 fetchHistory 已记录 seq=5，后到 seq=3 应被丢弃
    adapter.emit({ type: 'user/message', messageId: 'stale', seq: 3, content: '旧事件' })
    expect(events1).toHaveLength(0)
    expect(warn).toHaveBeenCalledTimes(1)
    dispose1()

    // 重新 open 后拥有独立的 lastSeq，seq=1 可正常接收
    const events2: ChatSessionEvent[] = []
    const dispose2 = transport.open({ onEvent: (e) => events2.push(e) })
    adapter.emit({ type: 'user/message', messageId: 'fresh', seq: 1, content: '新会话' })
    expect(events2).toHaveLength(1)
    dispose2()
    warn.mockRestore()
  })

  it('open 的 disposer 释放订阅', () => {
    const adapter = createFakeAdapter()
    const transport = createServerTransport(adapter)
    const onEvent = vi.fn()
    const dispose = transport.open({ onEvent })

    adapter.emit({ type: 'finish' })
    expect(onEvent).toHaveBeenCalledTimes(1)

    dispose()
    expect(adapter.unsubscribed()).toBe(true)
    adapter.emit({ type: 'finish' })
    adapter.disconnect()
    expect(onEvent).toHaveBeenCalledTimes(1)
    expect(adapter.fetchHistory).not.toHaveBeenCalled()
  })

  it('断开后以 { afterSeq: lastSeq } 补拉历史再 fold', async () => {
    const catchUp: ChatSessionEvent[] = [
      { type: 'user/message', messageId: 'u2', seq: 2, content: '补拉' }
    ]
    const adapter = createFakeAdapter({ catchUp })
    const transport = createServerTransport(adapter)
    let state = createFoldState()
    const onDisconnect = vi.fn()
    transport.open({
      onEvent(event) {
        state = foldSessionEvent(state, event)
      },
      onDisconnect
    })

    adapter.emit({ type: 'user/message', messageId: 'u1', seq: 1, content: '已有' })
    adapter.disconnect()

    await vi.waitFor(() => {
      expect(adapter.fetchHistory).toHaveBeenCalledWith({ afterSeq: 1 })
      expect(state.messages.map((m) => m.id)).toEqual(['u1', 'u2'])
      expect(onDisconnect).toHaveBeenCalledTimes(1)
    })
  })

  it('send / cancel 忙碌去重；respond 按 rpcId 独立去重；selectModel 采用 latest-wins', async () => {
    const adapter = createFakeAdapter()
    let releaseSend!: () => void
    let releaseCancel!: () => void
    const respondResolvers = new Map<string, () => void>()
    const selectResolvers: (() => void)[] = []

    adapter.send = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          releaseSend = resolve
        })
    )
    adapter.cancel = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          releaseCancel = resolve
        })
    )
    adapter.respond = vi.fn(
      (rpcId: string) =>
        new Promise<void>((resolve) => {
          respondResolvers.set(rpcId, resolve)
        })
    )
    adapter.selectModel = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          selectResolvers.push(resolve)
        })
    )

    const transport = createServerTransport(adapter)

    const send1 = transport.send('a')
    const send2 = transport.send('b')
    expect(adapter.send).toHaveBeenCalledTimes(1)
    releaseSend()
    await Promise.all([send1, send2])

    const cancel1 = transport.cancel()
    const cancel2 = transport.cancel()
    expect(adapter.cancel).toHaveBeenCalledTimes(1)
    releaseCancel()
    await Promise.all([cancel1, cancel2])

    // respond：同 rpcId 去重，不同 rpcId 并发执行不丢弃
    const r1a = transport.respond('rpc-1', true)
    const r1b = transport.respond('rpc-1', true)
    const r2 = transport.respond('rpc-2', false)
    expect(adapter.respond).toHaveBeenCalledTimes(2)
    expect(adapter.respond).toHaveBeenNthCalledWith(1, 'rpc-1', true, undefined)
    expect(adapter.respond).toHaveBeenNthCalledWith(2, 'rpc-2', false, undefined)
    respondResolvers.get('rpc-1')!()
    respondResolvers.get('rpc-2')!()
    await Promise.all([r1a, r1b, r2])

    // selectModel：latest-wins，跳过中间态 m2，完成后立即补发最新 m3
    const s1 = transport.selectModel('p', 'm1')
    const s2 = transport.selectModel('p', 'm2')
    const s3 = transport.selectModel('p', 'm3')
    expect(adapter.selectModel).toHaveBeenCalledTimes(1)
    expect(adapter.selectModel).toHaveBeenNthCalledWith(1, 'p', 'm1')

    selectResolvers[0]!()
    await s1
    await vi.waitFor(() => {
      expect(adapter.selectModel).toHaveBeenCalledTimes(2)
    })
    expect(adapter.selectModel).toHaveBeenNthCalledWith(2, 'p', 'm3')

    selectResolvers[1]!()
    await Promise.all([s2, s3])
  })
})
