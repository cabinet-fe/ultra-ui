// @vitest-environment happy-dom

import { describe, expect, it, vi } from 'vite-plus/test'
import { computed, effectScope, nextTick, ref } from 'vue'

import { getMessageReasoning, getMessageText, getMessageToolCalls } from '../message-helpers'
import {
  createServerTransport,
  isServerTransport,
  type ChatSessionAdapter,
  type ChatSessionEvent
} from '../session'
import { createOpenAITransport } from '../transports'
import type {
  ChatAssistantMessage,
  ChatMessage,
  ChatReasoningPart,
  ChatTool,
  ChatTransport,
  ChatTransportHandlers,
  ChatTransportRequest
} from '../types'
import { useChat } from '../use-chat'

const textTransport = (text: string): ChatTransport => {
  return (_req, handlers) => {
    handlers.onTextDelta(text)
  }
}

describe('useChat (v3 headless)', () => {
  it('流式追加 assistant parts 并发出 onFinish，自动记录 durationMs', async () => {
    const onSend = vi.fn()
    const onFinish = vi.fn()
    const chat = useChat({ transport: textTransport('你好'), onSend, onFinish })

    chat.send('hi')
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1))

    expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ role: 'user', content: 'hi' }))
    const messages = chat.messages.value
    expect(messages).toHaveLength(2)
    expect(messages[0]).toMatchObject({ role: 'user', content: 'hi' })
    const assistant = messages[1] as ChatAssistantMessage
    expect(assistant.role).toBe('assistant')
    expect(assistant.status).toBe('done')
    expect(typeof assistant.durationMs).toBe('number')
    expect(getMessageText(assistant)).toBe('你好')
    expect(chat.running.value).toBe(false)
  })

  it('reasoning part 在正文到达时自动封口并计算 durationMs', async () => {
    const onFinish = vi.fn()
    const transport: ChatTransport = (_req, handlers) => {
      handlers.onReasoningDelta?.('想')
      handlers.onReasoningDelta?.('一下')
      handlers.onTextDelta('答案')
    }
    const chat = useChat({ transport, onFinish })

    chat.send('1+1=?')
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1))

    const assistant = chat.messages.value[1] as ChatAssistantMessage
    expect(assistant.parts.map((p) => p.type)).toEqual(['reasoning', 'text'])
    expect(getMessageReasoning(assistant)).toBe('想一下')
    expect(getMessageText(assistant)).toBe('答案')
    const reasoningPart = assistant.parts[0] as ChatReasoningPart
    expect(reasoningPart.streaming).toBe(false)
    expect(typeof reasoningPart.durationMs).toBe('number')
  })

  it('跨多轮工具调用产出单条 ChatAssistantMessage，支持 onToolCallDelta 实时流式展示', async () => {
    const onFinish = vi.fn()
    const onToolCall = vi.fn()
    const requests: ChatTransportRequest[] = []

    const transport: ChatTransport = (req, handlers) => {
      requests.push(req)
      if (requests.length === 1) {
        handlers.onToolCallDelta?.({ id: 'call-1', name: 'add', argumentsDelta: '{"a":1,' })
        handlers.onToolCallDelta?.({ id: 'call-1', argumentsDelta: '"b":2}' })
        handlers.onToolCall?.({ id: 'call-1', name: 'add', arguments: '{"a":1,"b":2}' })
      } else {
        handlers.onTextDelta('结果是 3')
      }
    }

    const execute = vi.fn(({ a, b }: { a: number; b: number }) => a + b)
    const tools: ChatTool[] = [{ name: 'add', description: '加法', parameters: {}, execute }]

    const chat = useChat({ transport, tools, onFinish, onToolCall })
    chat.send('算一下')
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1))

    expect(execute).toHaveBeenCalledWith(
      { a: 1, b: 2 },
      expect.objectContaining({
        toolCall: expect.anything(),
        requestInteraction: expect.any(Function)
      })
    )
    expect(onToolCall).toHaveBeenCalledTimes(1)
    expect(requests).toHaveLength(2)

    // v3：一轮对话只产生 [user, assistant] 两条消息，工具与后续文本按时间线落在 assistant.parts 中
    expect(chat.messages.value.map((m) => m.role)).toEqual(['user', 'assistant'])
    const assistant = chat.messages.value[1] as ChatAssistantMessage
    expect(assistant.parts.map((p) => p.type)).toEqual(['tool', 'text'])
    expect(getMessageToolCalls(assistant)[0]).toMatchObject({
      id: 'call-1',
      status: 'success',
      result: '3'
    })
    expect(typeof getMessageToolCalls(assistant)[0]?.startedAt).toBe('number')
    expect(typeof getMessageToolCalls(assistant)[0]?.durationMs).toBe('number')
    expect(getMessageText(assistant)).toBe('结果是 3')
  })

  it('并行 + 串行混合执行：相邻 parallel: true 工具并行，普通工具串行且保持 parts 顺序', async () => {
    const onFinish = vi.fn()
    const order: string[] = []
    let releaseP1!: () => void
    let releaseP2!: () => void
    let round = 0

    const transport: ChatTransport = (_req, handlers) => {
      round++
      if (round === 1) {
        handlers.onToolCall?.({ id: 'c1', name: 'p1', arguments: '{}' })
        handlers.onToolCall?.({ id: 'c2', name: 'p2', arguments: '{}' })
        handlers.onToolCall?.({ id: 'c3', name: 's1', arguments: '{}' })
      } else {
        handlers.onTextDelta('done')
      }
    }

    const tools: ChatTool[] = [
      {
        name: 'p1',
        description: 'p1',
        parameters: {},
        parallel: true,
        execute: () =>
          new Promise((resolve) => {
            order.push('start:p1')
            releaseP1 = () => {
              order.push('end:p1')
              resolve('r1')
            }
          })
      },
      {
        name: 'p2',
        description: 'p2',
        parameters: {},
        parallel: true,
        execute: () =>
          new Promise((resolve) => {
            order.push('start:p2')
            releaseP2 = () => {
              order.push('end:p2')
              resolve('r2')
            }
          })
      },
      {
        name: 's1',
        description: 's1',
        parameters: {},
        execute: () => {
          order.push('run:s1')
          return 'r3'
        }
      }
    ]

    const chat = useChat({ transport, tools, onFinish })
    chat.send('go')

    await vi.waitFor(() => {
      // p1 和 p2 同时启动，s1 必须等它们都完成才启动
      expect(order).toEqual(['start:p1', 'start:p2'])
    })

    releaseP2()
    await Promise.resolve()
    expect(order).toEqual(['start:p1', 'start:p2', 'end:p2'])

    releaseP1()
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1))

    expect(order).toEqual(['start:p1', 'start:p2', 'end:p2', 'end:p1', 'run:s1'])
    const calls = getMessageToolCalls(chat.messages.value[1]!)
    expect(calls.map((c) => [c.id, c.result])).toEqual([
      ['c1', 'r1'],
      ['c2', 'r2'],
      ['c3', 'r3']
    ])
  })

  it('needsConfirm 与 ctx.requestInteraction 统一入队 pendingInteractions', async () => {
    const onFinish = vi.fn()
    let round = 0
    const transport: ChatTransport = (_req, handlers) => {
      round++
      if (round === 1) {
        handlers.onToolCall?.({ id: 'call-1', name: 'del', arguments: '{}' })
      } else {
        handlers.onTextDelta('已处理')
      }
    }

    const execute = vi.fn(() => 'deleted')
    const tools: ChatTool[] = [
      { name: 'del', description: '删除', parameters: {}, needsConfirm: true, execute }
    ]

    const chat = useChat({ transport, tools, onFinish })
    chat.send('删除文件')

    await vi.waitFor(() => {
      expect(chat.pendingInteractions.value).toHaveLength(1)
    })
    expect(chat.pendingInteractions.value[0]).toMatchObject({
      kind: 'approval',
      callId: 'call-1',
      payload: { approvalId: 'call-1', toolName: 'del', callId: 'call-1' }
    })
    expect(execute).not.toHaveBeenCalled()

    chat.respondToolCall('call-1', true)
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1))
    expect(execute).toHaveBeenCalledTimes(1)
    expect(chat.pendingInteractions.value).toEqual([])
    expect(getMessageToolCalls(chat.messages.value[1]!)[0]?.status).toBe('success')
  })

  it('needsConfirm 拒绝后不执行并标记 rejected', async () => {
    const onFinish = vi.fn()
    let round = 0
    const transport: ChatTransport = (_req, handlers) => {
      round++
      if (round === 1) {
        handlers.onToolCall?.({ id: 'call-1', name: 'del', arguments: '{}' })
      } else {
        handlers.onTextDelta('好的，不删了')
      }
    }

    const execute = vi.fn()
    const tools: ChatTool[] = [
      { name: 'del', description: '删除', parameters: {}, needsConfirm: true, execute }
    ]

    const chat = useChat({ transport, tools, onFinish })
    chat.send('删除文件')

    await vi.waitFor(() => {
      expect(getMessageToolCalls(chat.messages.value[1]!)[0]?.status).toBe('awaiting-confirm')
    })

    chat.respondToolCall('call-1', false)
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1))

    expect(execute).not.toHaveBeenCalled()
    expect(getMessageToolCalls(chat.messages.value[1]!)[0]?.status).toBe('rejected')
    expect(getMessageText(chat.messages.value[1]!)).toBe('好的，不删了')
  })

  it('abort 中断流与未监听 signal 的挂起工具；onScopeDispose 自动中断', async () => {
    const onFinish = vi.fn()
    const transport: ChatTransport = (_req, handlers) => {
      handlers.onToolCall?.({ id: 'call-1', name: 'slow', arguments: '{}' })
    }
    const tools: ChatTool[] = [
      { name: 'slow', description: '慢工具', parameters: {}, execute: () => new Promise(() => {}) }
    ]

    const scope = effectScope()
    const chat = scope.run(() => useChat({ transport, tools, onFinish }))!
    chat.send('开始')

    await vi.waitFor(() => {
      expect(getMessageToolCalls(chat.messages.value[1]!)[0]?.status).toBe('running')
    })

    // 销毁 scope 自动触发 abort
    scope.stop()
    await vi.waitFor(() => {
      expect(chat.running.value).toBe(false)
    })
    expect((chat.messages.value[1] as ChatAssistantMessage).status).toBe('aborted')
    expect(getMessageToolCalls(chat.messages.value[1]!)[0]).toMatchObject({
      status: 'error',
      error: 'Aborted'
    })
    expect(onFinish).not.toHaveBeenCalled()
  })

  it('transport 报错时写入 assistant.error 与顶层 error，触发 onError', async () => {
    const onError = vi.fn()
    const failure = new Error('网络错误')
    const transport: ChatTransport = (_req, handlers) => {
      handlers.onError?.(failure)
    }

    const chat = useChat({ transport, onError })
    chat.send('hi')

    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith(failure))
    const assistant = chat.messages.value[1] as ChatAssistantMessage
    expect(assistant.status).toBe('error')
    expect(assistant.error).toBe('网络错误')
    expect(chat.error.value).toBe(failure)
    expect(chat.running.value).toBe(false)
  })

  it('regenerate 支持任意消息 id（缺省末轮）；editAndResend 编辑并截断重发', async () => {
    const onFinish = vi.fn()
    let count = 0
    const transport: ChatTransport = (req, handlers) => {
      count++
      const lastUser = [...req.messages].reverse().find((m) => m.role === 'user')
      handlers.onTextDelta(`回答${count}:${lastUser?.content}`)
    }

    const chat = useChat({ transport, onFinish })
    chat.send('第一问')
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1))
    chat.send('第二问')
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(2))

    expect(chat.messages.value).toHaveLength(4)

    // 缺省 regenerate 重新生成末轮
    chat.regenerate()
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(3))
    expect(chat.messages.value).toHaveLength(4)
    expect(getMessageText(chat.messages.value[3]!)).toBe('回答3:第二问')

    // 指定第一轮助手消息 id 重新生成（截断第二轮）
    const firstAssistantId = chat.messages.value[1]!.id
    chat.regenerate(firstAssistantId)
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(4))
    expect(chat.messages.value).toHaveLength(2)
    expect(getMessageText(chat.messages.value[1]!)).toBe('回答4:第一问')

    // editAndResend 编辑第一条用户消息并重发
    const firstUserId = chat.messages.value[0]!.id
    chat.editAndResend(firstUserId, '修改后的问题')
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(5))
    expect(chat.messages.value).toHaveLength(2)
    expect(chat.messages.value[0]).toMatchObject({ id: firstUserId, content: '修改后的问题' })
    expect(getMessageText(chat.messages.value[1]!)).toBe('回答5:修改后的问题')
  })

  it('models 缺省自动回落至 OpenAITransport.models，并自动校正 reasoningLevel', async () => {
    const openai = createOpenAITransport({
      providers: [
        {
          id: 'p1',
          endpoint: '/api/chat/completions',
          models: [
            {
              id: 'm1',
              reasoningLevels: [
                { value: '', label: '关闭' },
                { value: 'low', label: '低' },
                { value: 'high', label: '高' }
              ],
              defaultReasoningLevel: 'low'
            },
            { id: 'm2' }
          ]
        }
      ]
    })

    const chat = useChat({ transport: openai })
    await nextTick()
    expect(chat.models.value.map((m) => m.id)).toEqual(['m1', 'm2'])
    expect(chat.model.value).toBe('m1')
    expect(chat.reasoningLevel.value).toBe('low')

    // 空字符串关闭档位须视为有效值保留，不被 defaultReasoningLevel 覆盖
    chat.reasoningLevel.value = ''
    await nextTick()
    expect(chat.reasoningLevel.value).toBe('')

    chat.model.value = 'm2'
    await nextTick()
    expect(chat.reasoningLevel.value).toBeUndefined()
  })

  it('生成中 send 入队 FIFO 接续、startQueued 插队、clear 清空队列与统计', async () => {
    const resolvers: (() => void)[] = []
    const transport: ChatTransport = (req, handlers) => {
      const lastUser = [...req.messages].reverse().find((m) => m.role === 'user')
      return new Promise<void>((resolve) => {
        resolvers.push(() => {
          handlers.onTextDelta(`回复:${lastUser?.content}`)
          resolve()
        })
        req.signal.addEventListener('abort', () => resolve(), { once: true })
      })
    }

    const chat = useChat({ transport })
    chat.send('一')
    chat.send('二')
    chat.send('三')
    expect(chat.queue.value.map((q) => q.content)).toEqual(['二', '三'])

    chat.startQueued(chat.queue.value[1]!.id)
    await vi.waitFor(() => {
      const users = chat.messages.value.filter((m) => m.role === 'user').map((m) => m.content)
      expect(users).toEqual(['一', '三'])
    })
    expect(chat.queue.value.map((q) => q.content)).toEqual(['二'])

    resolvers[1]!()
    await vi.waitFor(() => {
      expect(chat.messages.value.filter((m) => m.role === 'user')).toHaveLength(3)
    })

    chat.clear()
    expect(chat.messages.value).toEqual([])
    expect(chat.queue.value).toEqual([])
    expect(chat.tokenUsage.value).toBeNull()
  })

  it('terminal 工具与 maxToolRounds 正常终结对话', async () => {
    const onFinish = vi.fn()
    const requests: ChatTransportRequest[] = []
    const transport: ChatTransport = (req, handlers) => {
      requests.push(req)
      handlers.onToolCall?.({ id: `c-${requests.length}`, name: 'weather', arguments: '{}' })
    }

    const chat = useChat({
      transport,
      tools: [
        {
          name: 'weather',
          description: '查天气',
          parameters: {},
          terminal: true,
          execute: () => 26
        }
      ],
      onFinish
    })
    chat.send('天气')
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1))
    expect(requests).toHaveLength(1)

    // maxToolRounds 截断
    const onFinish2 = vi.fn()
    const requests2: ChatTransportRequest[] = []
    const chat2 = useChat({
      transport: (req, handlers) => {
        requests2.push(req)
        handlers.onToolCall?.({ id: `c-${requests2.length}`, name: 'noop', arguments: '{}' })
      },
      tools: [{ name: 'noop', description: 'noop', parameters: {}, execute: () => ({}) }],
      maxToolRounds: 3,
      onFinish: onFinish2
    })
    chat2.send('loop')
    await vi.waitFor(() => expect(onFinish2).toHaveBeenCalledTimes(1))
    expect(requests2).toHaveLength(3)
  })

  it('受控 writable Ref（v-model:messages 形态）同步无丢失', async () => {
    const external = ref<ChatMessage[]>([])
    const controlled = computed<ChatMessage[]>({
      get: () => external.value,
      set: (val) => {
        external.value = val
      }
    })
    const onFinish = vi.fn()
    const chat = useChat({
      transport: async (_req, handlers) => {
        await Promise.resolve()
        handlers.onTextDelta('受控回答')
      },
      messages: controlled,
      onFinish
    })

    chat.send('hi')
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1))
    expect(external.value).toHaveLength(2)
    expect(getMessageText(external.value[1]!)).toBe('受控回答')
  })

  it('累计 tokenUsage / lastTurnUsage / lastRequestUsage，builtinTools 同名优先', async () => {
    const onFinish = vi.fn()
    let round = 0
    const transport: ChatTransport = (_req, handlers) => {
      round++
      if (round === 1) {
        handlers.onToolCall?.({ id: 'c1', name: 'shared', arguments: '{}' })
        handlers.onUsage?.({ promptTokens: 10, completionTokens: 4, totalTokens: 14 })
      } else {
        handlers.onTextDelta('done')
        handlers.onUsage?.({ promptTokens: 20, completionTokens: 2, totalTokens: 22 })
      }
    }

    const builtinExec = vi.fn(() => 'from-builtin')
    const userExec = vi.fn(() => 'from-user')
    const chat = useChat({
      transport,
      builtinTools: [{ name: 'shared', description: 'b', parameters: {}, execute: builtinExec }],
      tools: [{ name: 'shared', description: 'u', parameters: {}, execute: userExec }],
      onFinish
    })

    chat.send('hi')
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1))

    expect(builtinExec).toHaveBeenCalledTimes(1)
    expect(userExec).not.toHaveBeenCalled()
    expect(chat.lastRequestUsage.value).toEqual({
      promptTokens: 20,
      completionTokens: 2,
      totalTokens: 22
    })
    expect(chat.lastTurnUsage.value).toEqual({
      promptTokens: 30,
      completionTokens: 6,
      totalTokens: 36
    })
    expect(chat.tokenUsage.value).toEqual({
      promptTokens: 30,
      completionTokens: 6,
      totalTokens: 36
    })
  })
})

function createFakeAdapter(options?: {
  history?: ChatSessionEvent[]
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
    fetchHistory: vi.fn(async () => ({ events: options?.history ?? [], hasMore: false })),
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

describe('useChat session (v3)', () => {
  it('open + fetchHistory 批量 fold 后单次同步；chunk 经 RAF 合批并在非 chunk 前 flush', async () => {
    const adapter = createFakeAdapter({
      history: [
        { type: 'user/message', messageId: 'u1', seq: 1, content: '历史1' },
        { type: 'assistant/message', messageId: 'a1', seq: 2, content: '回复1' }
      ]
    })
    const onFinish = vi.fn()
    const onError = vi.fn()
    const chat = useChat({ transport: createServerTransport(adapter), onFinish, onError })

    await vi.waitFor(() => expect(chat.messages.value).toHaveLength(2))
    expect(getMessageText(chat.messages.value[1]!)).toBe('回复1')

    // 连续 chunk 在 RAF 合批，遇非 chunk（finish）立即 flush 保持顺序
    adapter.emit({ type: 'assistant/chunk', messageId: 'a2', delta: '你' })
    adapter.emit({ type: 'assistant/chunk', messageId: 'a2', delta: '好' })
    adapter.emit({ type: 'finish' })

    expect(chat.messages.value).toHaveLength(3)
    expect(getMessageText(chat.messages.value[2]!)).toBe('你好')
    expect((chat.messages.value[2] as ChatAssistantMessage).status).toBe('done')
    expect(onFinish).toHaveBeenCalledTimes(1)

    // 同步 lastRequestUsage 与 error 回调
    adapter.emit({
      type: 'projection',
      key: 'lastRequestUsage',
      seq: 3,
      value: { promptTokens: 100, completionTokens: 20, totalTokens: 120 }
    })
    expect(chat.lastRequestUsage.value).toEqual({
      promptTokens: 100,
      completionTokens: 20,
      totalTokens: 120
    })

    adapter.emit({ type: 'error', code: 'boom', message: '服务端异常' })
    expect(chat.error.value?.message).toBe('服务端异常')
    expect(onError).toHaveBeenCalledTimes(1)
  })

  it('transport 更换或作用域销毁时调用 disposer', async () => {
    const adapter1 = createFakeAdapter()
    const adapter2 = createFakeAdapter()
    const transportRef = ref(createServerTransport(adapter1))
    expect(isServerTransport(transportRef.value)).toBe(true)

    const scope = effectScope()
    scope.run(() => {
      useChat({ transport: transportRef })
    })
    await vi.waitFor(() => expect(adapter1.fetchHistory).toHaveBeenCalled())
    expect(adapter1.unsubscribed()).toBe(false)

    transportRef.value = createServerTransport(adapter2)
    await vi.waitFor(() => expect(adapter2.fetchHistory).toHaveBeenCalled())
    expect(adapter1.unsubscribed()).toBe(true)

    scope.stop()
    expect(adapter2.unsubscribed()).toBe(true)
  })

  it('approval 与 question 统一走 pendingInteractions 与 respondInteraction', async () => {
    const adapter = createFakeAdapter()
    const chat = useChat({ transport: createServerTransport(adapter) })
    await vi.waitFor(() => expect(adapter.fetchHistory).toHaveBeenCalled())

    adapter.emit({ type: 'tool/call', callId: 'c1', name: 'del', arguments: '{}', seq: 1 })
    adapter.emit({
      type: 'approval/requested',
      approvalId: 'ap1',
      toolName: 'del',
      callId: 'c1',
      rpcId: 'rpc-call'
    })
    expect(chat.pendingInteractions.value).toHaveLength(1)
    expect(getMessageToolCalls(chat.messages.value[0]!)[0]?.status).toBe('awaiting-confirm')

    chat.respondToolCall('c1', true)
    await vi.waitFor(() => {
      expect(adapter.respond).toHaveBeenCalledWith('rpc-call', true, undefined)
    })

    adapter.emit({
      type: 'question/requested',
      rpcId: 'rpc-q',
      questions: [{ question: '选一个', options: ['A', 'B'] }]
    })
    expect(
      chat.pendingInteractions.value.some((i) => i.id === 'rpc-q' && i.kind === 'question')
    ).toBe(true)
    chat.respondInteraction('rpc-q', true, [{ question: '选一个', answer: 'A' }])
    await vi.waitFor(() => {
      expect(adapter.respond).toHaveBeenCalledWith('rpc-q', true, [
        { question: '选一个', answer: 'A' }
      ])
    })
  })

  it('已 open 时模型切换走 selectModel(providerId, modelId)', async () => {
    const adapter = createFakeAdapter()
    const chat = useChat({
      transport: createServerTransport(adapter),
      models: [
        { id: 'm1', providerId: 'p1' },
        { id: 'm2', providerId: 'p1' }
      ],
      model: 'm1'
    })
    await vi.waitFor(() => expect(adapter.fetchHistory).toHaveBeenCalled())
    expect(adapter.selectModel).not.toHaveBeenCalled()

    chat.model.value = 'm2'
    await nextTick()
    expect(adapter.selectModel).toHaveBeenCalledWith('p1', 'm2')
  })

  it('omitFromHistory: 当轮保留完整结果，后续用户轮次替换为精简占位且不修改 UI 消息', async () => {
    const onFinish = vi.fn()
    const requests: ChatTransportRequest[] = []
    const hugePayload = 'row-data-'.repeat(200)

    const transport: ChatTransport = (req, handlers) => {
      requests.push(req)
      if (requests.length === 1) {
        handlers.onToolCall?.({
          id: 'call-big',
          name: 'call_tool',
          arguments: JSON.stringify({ name: 'bigQuery', arguments: {} })
        })
      } else if (requests.length === 2) {
        handlers.onTextDelta('已分析完成')
      } else {
        handlers.onTextDelta('继续回答')
      }
    }

    const tools: ChatTool[] = [
      {
        name: 'bigQuery',
        description: '大输出查询',
        defer: true,
        omitFromHistory: true,
        parameters: {},
        execute: () => ({ raw: hugePayload })
      }
    ]

    const chat = useChat({ transport, tools, onFinish })
    chat.send('查一下数据')
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1))

    // 当轮第 2 次请求（depth=1）仍可看到完整工具结果
    const round2Tool = getMessageToolCalls(requests[1]!.messages[1] as ChatAssistantMessage)[0]!
    expect(round2Tool.result).toContain(hugePayload)

    // 第 2 轮用户对话（depth=0）：历史消息中的 tool result 被替换为精简占位
    chat.send('再帮我总结一下')
    await vi.waitFor(() => expect(onFinish).toHaveBeenCalledTimes(2))

    const turn2HistoryTool = getMessageToolCalls(
      requests[2]!.messages[1] as ChatAssistantMessage
    )[0]!
    expect(turn2HistoryTool.result).toContain('已省略工具')
    expect(turn2HistoryTool.result).not.toContain(hugePayload)

    // UI 消息列表里的原始结果不受影响
    const uiTool = getMessageToolCalls(chat.messages.value[1] as ChatAssistantMessage)[0]!
    expect(uiTool.result).toContain(hugePayload)
  })
})
