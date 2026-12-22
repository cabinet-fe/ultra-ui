// @vitest-environment happy-dom

/**
 * 复现床架(bedrock/opencode)会话面板「消息数量跳变 / 完成与思考中来回翻转」的仿真测试。
 *
 * 驱动源是 opencode 1.18.31 实测事件序列(慢工具 + 排队续问)，经真实的
 * bedrock adapter(/api/harness.ts)→ createServerTransport → fold → message-list
 * turns 分组逐帧检查 UI 可见状态。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { createFoldState, foldSessionEvent, type ChatFoldState } from '../fold'
import { getMessageText } from '../message-helpers'
import { createServerTransport } from '../session'
import type { ChatAssistantMessage, ChatMessage } from '../types'
import { createHarnessSessionAdapter, type HarnessFrame } from './fixtures/bedrock/harness'

const mockApi = vi.hoisted(() => ({
  get: async (
    _path: string,
    _opts?: { query?: Record<string, unknown> }
  ): Promise<{ body: unknown }> => ({ body: {} }),
  post: async (_path: string, _body?: unknown): Promise<{ body: unknown }> => ({ body: {} })
}))

vi.mock('./fixtures/bedrock/http', () => ({
  getAccessToken: () => 'test-token',
  http: {
    get: (path: string, opts?: { query?: Record<string, unknown> }) => mockApi.get(path, opts),
    post: (path: string, body?: unknown) => mockApi.post(path, body)
  }
}))

type HistoryMessage = {
  id: string
  role: string
  content?: {
    type: string
    id?: string
    text?: string
    callID?: string
    name?: string
    state?: unknown
  }[]
}

const historyStore: HistoryMessage[] = []

function setHistory(list: HistoryMessage[]): void {
  historyStore.length = 0
  historyStore.push(...list)
}

interface MockSocket {
  url: string
  onmessage: ((e: { data: string }) => void) | null
  onclose: (() => void) | null
  onerror: (() => void) | null
  close(): void
}

let sockets: MockSocket[] = []
let serverReplay: ((after: number) => HarnessFrame[]) | null = null

class MockWebSocket implements MockSocket {
  url: string
  onmessage: ((e: { data: string }) => void) | null = null
  onclose: (() => void) | null = null
  onerror: (() => void) | null = null
  closed = false

  constructor(url: string) {
    this.url = url
    sockets.push(this)
  }

  close(): void {
    if (this.closed) return
    this.closed = true
    this.onclose?.()
  }

  serverPush(frame: HarnessFrame): void {
    this.onmessage?.({ data: JSON.stringify(frame) })
  }

  /** 模拟服务端：回放 after 之后的持久帧 */
  serverConnect(): void {
    const after = Number(new URL(this.url).searchParams.get('after') ?? '0')
    for (const frame of serverReplay?.(after) ?? []) this.serverPush(frame)
  }
}

// ---- message-list 的 turns 分组（基于 v3 parts 段模型） ----

const isFinalStatus = (msg?: ChatAssistantMessage) =>
  msg?.status === 'done' || msg?.status === 'error' || msg?.status === 'aborted'

/** 返回 UI 可见结构: 每轮 { user, steps(段) | answer | tail } */
function uiSnapshot(messages: ChatMessage[], running: boolean) {
  const grouped: {
    key: string
    userMsg?: Extract<ChatMessage, { role: 'user' }>
    assistants: ChatAssistantMessage[]
  }[] = []
  for (const msg of messages) {
    if (msg.role === 'user') {
      grouped.push({ key: msg.id, userMsg: msg, assistants: [] })
      continue
    }
    const last = grouped[grouped.length - 1]
    if (last) last.assistants.push(msg)
    else grouped.push({ key: msg.id, assistants: [msg] })
  }
  let visibleItems = 0
  const parts: string[] = []
  grouped.forEach((turn, index) => {
    const segments: { steps: number; answer?: ChatAssistantMessage }[] = []
    let current: { steps: number; answer?: ChatAssistantMessage } = { steps: 0 }
    for (const msg of turn.assistants) {
      for (const part of msg.parts) {
        if (part.type === 'reasoning' || part.type === 'tool') {
          current.steps += 1
        } else if (part.type === 'text' && part.text) {
          current.answer = msg
          segments.push(current)
          current = { steps: 0 }
        }
      }
    }
    if (current.steps) segments.push(current)

    const isLastTurn = index === grouped.length - 1
    const lastMsg = turn.assistants[turn.assistants.length - 1]
    const live = isLastTurn && (running || !isFinalStatus(lastMsg))

    if (turn.userMsg) visibleItems += 1
    segments.forEach((segment, segIndex) => {
      if (segment.steps) {
        visibleItems += 1
        const segLive = live && segIndex === segments.length - 1 && !segment.answer
        parts.push(segLive ? `steps(${segment.steps},live)` : `steps(${segment.steps},已完成)`)
      }
      if (segment.answer) {
        visibleItems += 1
        parts.push(`answer:${segment.answer.status}`)
      }
    })
    if (
      lastMsg &&
      !getMessageText(lastMsg) &&
      (lastMsg.status === 'error' || lastMsg.status === 'aborted')
    ) {
      visibleItems += 1
      parts.push(`tail:${lastMsg.status}`)
    }
  })
  return { running, visibleItems, parts }
}

// ---- 帧构造工具(对齐 opencode 实测 wire) ----

const SES = 'ses_test'
let seq = 0
const nextSeq = () => ++seq

function statusFrame(name: string, extra: Record<string, unknown> = {}): HarnessFrame {
  return { seq: 0, sessionId: SES, kind: 'status', status: { name, ...extra } as never }
}
function durable(frame: HarnessFrame, s: number): HarnessFrame {
  frame.seq = s
  return frame
}
function textDelta(msgId: string, delta: string): HarnessFrame {
  return {
    seq: 0,
    sessionId: SES,
    kind: 'message_delta',
    messageDelta: { assistantMessageId: msgId, textId: 'text-0', delta }
  }
}
function reasoningDelta(msgId: string, delta: string): HarnessFrame {
  return {
    seq: 0,
    sessionId: SES,
    kind: 'reasoning_delta',
    reasoningDelta: { assistantMessageId: msgId, delta }
  }
}
function textEnded(msgId: string, text: string): HarnessFrame {
  return {
    seq: nextSeq(),
    sessionId: SES,
    kind: 'message_text',
    messageText: { assistantMessageId: msgId, textId: 'text-0', text }
  }
}
function toolCall(msgId: string, callId: string): HarnessFrame {
  return {
    seq: nextSeq(),
    sessionId: SES,
    kind: 'tool_call',
    toolCall: { assistantMessageId: msgId, callId, tool: 'bash', input: { command: 'sleep 8' } }
  }
}
function toolResult(callId: string): HarnessFrame {
  return {
    seq: nextSeq(),
    sessionId: SES,
    kind: 'tool_result',
    toolResult: { assistantMessageId: 'msg_A', callId, output: 'slow-done' }
  }
}

describe('bedrock harness 会话面板仿真', () => {
  let state: ChatFoldState
  let dispose: (() => void) | undefined

  beforeEach(() => {
    vi.useFakeTimers()
    sockets = []
    serverReplay = null
    seq = 0
    setHistory([])
    mockApi.get = async (path: string) => {
      if (path.endsWith('/messages')) {
        return { body: { items: [...historyStore], total_pages: 1 } }
      }
      return { body: {} }
    }
    mockApi.post = async () => ({ body: { id: '', admitted_seq: 0 } })
    vi.stubGlobal('WebSocket', MockWebSocket as unknown as typeof WebSocket)
  })

  afterEach(() => {
    dispose?.()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  function attach(): void {
    const adapter = createHarnessSessionAdapter(SES, { initialPrompt: '跑起来' })
    const transport = createServerTransport(adapter)
    state = createFoldState()
    dispose = transport.open({
      onEvent(event) {
        state = foldSessionEvent(state, event)
      }
    })
  }

  async function flush(): Promise<void> {
    await vi.advanceTimersByTimeAsync(0)
    await Promise.resolve()
    await vi.advanceTimersByTimeAsync(0)
  }

  it('场景A: 健康单轮(慢工具+思考) 不应出现状态来回翻转', async () => {
    attach()
    await flush()
    const ws = sockets[0]!
    ws.serverConnect()

    const flips: string[] = []
    const record = (label: string) => {
      const snap = uiSnapshot(state.messages, state.running)
      flips.push(
        `${label} => running=${snap.running} items=${snap.visibleItems} [${snap.parts.join(', ')}]`
      )
    }

    setHistory([{ id: 'msg_user', role: 'user', content: [{ type: 'text', text: '跑起来' }] }])
    await flush()

    ws.serverPush(durable(statusFrame('prompt_admitted', { messageId: 'msg_user' }), nextSeq()))
    ws.serverPush(durable(statusFrame('prompted', { messageId: 'msg_user' }), nextSeq()))
    record('prompted')

    // step1: msg_A 思考 + 工具调用(慢工具 8s,期间无事件)
    ws.serverPush(durable(statusFrame('step_started', { assistantMessageId: 'msg_A' }), nextSeq()))
    ws.serverPush(reasoningDelta('msg_A', '正在思考工具调用...'))
    record('step1-reasoning')
    ws.serverPush(durable(toolCall('msg_A', 'call_1'), nextSeq()))
    record('step1-toolcall')
    await vi.advanceTimersByTimeAsync(8000)
    ws.serverPush(durable(toolResult('call_1'), nextSeq()))
    ws.serverPush(durable(statusFrame('step_ended', { assistantMessageId: 'msg_A' }), nextSeq()))
    setHistory([
      { id: 'msg_user', role: 'user', content: [{ type: 'text', text: '跑起来' }] },
      {
        id: 'msg_A',
        role: 'assistant',
        content: [
          {
            type: 'tool',
            callID: 'call_1',
            name: 'bash',
            state: { status: 'completed', input: {}, output: 'slow-done' }
          }
        ]
      }
    ])
    record('step1-ended')

    // step2: msg_B 正文流式
    ws.serverPush(durable(statusFrame('step_started', { assistantMessageId: 'msg_B' }), nextSeq()))
    ws.serverPush(textDelta('msg_B', '命令'))
    record('step2-delta1')
    ws.serverPush(textDelta('msg_B', '输出为 slow-done'))
    record('step2-delta2')
    ws.serverPush(durable(textEnded('msg_B', '命令输出为 slow-done'), nextSeq()))
    ws.serverPush(durable(statusFrame('step_ended', { assistantMessageId: 'msg_B' }), nextSeq()))
    setHistory([
      { id: 'msg_user', role: 'user', content: [{ type: 'text', text: '跑起来' }] },
      {
        id: 'msg_A',
        role: 'assistant',
        content: [
          {
            type: 'tool',
            callID: 'call_1',
            name: 'bash',
            state: { status: 'completed', input: {}, output: 'slow-done' }
          }
        ]
      },
      {
        id: 'msg_B',
        role: 'assistant',
        content: [{ type: 'text', id: 'text-0', text: '命令输出为 slow-done' }]
      }
    ])
    record('turn1-end')

    ws.serverPush(statusFrame('idle'))
    record('idle')

    const beforeIdle = flips.slice(0, -1)
    for (const line of beforeIdle) {
      expect(line).not.toMatch(/running=false/)
    }
    const firstSettled = beforeIdle.findIndex((line) => line.includes('已完成'))
    expect(firstSettled).toBeGreaterThanOrEqual(0)
    for (const line of beforeIdle.slice(firstSettled)) {
      expect(line).not.toMatch(/,live\)/)
    }
  })

  it('场景B: WS 断线重连(流式中途) 观察状态翻转与内容重复', async () => {
    attach()
    await flush()
    const ws = sockets[0]!
    ws.serverConnect()
    setHistory([{ id: 'msg_user', role: 'user', content: [{ type: 'text', text: '跑起来' }] }])
    await flush()

    const flips: string[] = []
    const record = (label: string) => {
      const snap = uiSnapshot(state.messages, state.running)
      flips.push(
        `${label} => running=${snap.running} items=${snap.visibleItems} [${snap.parts.join(', ')}]`
      )
    }

    ws.serverPush(durable(statusFrame('prompt_admitted', { messageId: 'msg_user' }), nextSeq()))
    ws.serverPush(durable(statusFrame('prompted', { messageId: 'msg_user' }), nextSeq()))
    ws.serverPush(durable(statusFrame('step_started', { assistantMessageId: 'msg_B' }), nextSeq()))
    ws.serverPush(textDelta('msg_B', '命令输出'))
    record('streaming')

    setHistory([
      { id: 'msg_user', role: 'user', content: [{ type: 'text', text: '跑起来' }] },
      {
        id: 'msg_B',
        role: 'assistant',
        content: [{ type: 'text', id: 'text-0', text: '命令输出' }]
      }
    ])
    ws.close()
    await vi.advanceTimersByTimeAsync(50)
    record('disconnected(补拉后)')
    await vi.advanceTimersByTimeAsync(2500)
    const ws2 = sockets[1]!
    serverReplay = () => []
    ws2.serverConnect()
    ws2.serverPush(textDelta('msg_B', '为 slow-done'))
    record('重连续流')
    ws2.serverPush(durable(textEnded('msg_B', '命令输出为 slow-done'), nextSeq()))
    record('text-ended')

    const msgB = () => state.messages.find((m) => m.id === 'msg_B')
    expect(flips[1]).toMatch(/answer:streaming/)
    expect(flips[2]).toMatch(/answer:streaming/)
    expect(flips[3]).toMatch(/answer:done/)
    expect(getMessageText(msgB()!)).toBe('命令输出为 slow-done')
  })

  it('场景C: 运行中 history 补拉(落后空快照)不得清空直播内容或翻转 done', async () => {
    attach()
    await flush()
    const ws = sockets[0]!
    ws.serverConnect()
    const flips: string[] = []
    const flipsContent: string[] = []
    const record = (label: string) => {
      const snap = uiSnapshot(state.messages, state.running)
      flips.push(
        `${label} => running=${snap.running} items=${snap.visibleItems} [${snap.parts.join(', ')}]`
      )
      const target = state.messages.find((m) => m.id === 'msg_B')
      flipsContent.push(target ? getMessageText(target) : '')
    }

    setHistory([{ id: 'msg_user', role: 'user', content: [{ type: 'text', text: '跑起来' }] }])
    await flush()
    ws.serverPush(durable(statusFrame('prompted', { messageId: 'msg_user' }), nextSeq()))
    ws.serverPush(durable(statusFrame('step_started', { assistantMessageId: 'msg_B' }), nextSeq()))
    ws.serverPush(textDelta('msg_B', '部分'))
    record('live-delta')

    setHistory([
      { id: 'msg_user', role: 'user', content: [{ type: 'text', text: '跑起来' }] },
      { id: 'msg_B', role: 'assistant', content: [] }
    ])
    ws.close()
    await vi.advanceTimersByTimeAsync(50)
    record('补拉(空快照)')
    await vi.advanceTimersByTimeAsync(2500)
    const ws2 = sockets[1]!
    serverReplay = () => []
    ws2.serverConnect()
    ws2.serverPush(textDelta('msg_B', '文本'))
    record('重连续流')

    expect(flips[1]).toMatch(/answer:streaming/)
    expect(flipsContent[1]).toBe('部分')
    expect(flips[2]).toMatch(/answer:streaming/)
    expect(flipsContent[2]).toBe('部分文本')
  })

  it('场景D: 挂载早于 prompt 入库时, 合成用户轮次不被 prompt_admitted 重复', async () => {
    attach()
    await flush()
    const ws = sockets[0]!
    ws.serverConnect()
    await flush()

    const userTurns = () => state.messages.filter((m) => m.role === 'user')
    expect(userTurns()).toHaveLength(1)

    ws.serverPush(durable(statusFrame('prompt_admitted', { messageId: 'msg_user' }), nextSeq()))
    ws.serverPush(durable(statusFrame('prompted', { messageId: 'msg_user' }), nextSeq()))
    expect(userTurns()).toHaveLength(1)
    expect(state.running).toBe(true)
  })
})
