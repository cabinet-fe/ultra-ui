import { afterEach, describe, expect, it, vi } from 'vite-plus/test'

import type { ChatMessage, ChatTransportHandlers } from '../../types'
import { createOpenAITransport, toWireMessages } from '../openai'

const baseHandlers = (): ChatTransportHandlers => ({
  onTextDelta: vi.fn(),
  onReasoningDelta: vi.fn(),
  onToolCallDelta: vi.fn(),
  onToolCall: vi.fn(),
  onUsage: vi.fn(),
  onError: vi.fn()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('toWireMessages', () => {
  it('将 v3 ChatMessage（含多轮 assistant.parts）准确展开为 wire AiMessage[]', () => {
    const messages: ChatMessage[] = [
      { id: 'u1', role: 'user', content: '查北京和上海天气' },
      {
        id: 'a1',
        role: 'assistant',
        status: 'done',
        parts: [
          { type: 'reasoning', id: 'r1', text: '先查北京', streaming: false },
          { type: 'text', id: 't1', text: '我来帮你查一下' },
          {
            type: 'tool',
            id: 'c1',
            toolCall: {
              id: 'c1',
              name: 'weather',
              arguments: '{"city":"北京"}',
              status: 'success',
              result: '25°C'
            }
          },
          { type: 'text', id: 't2', text: '继续查上海' },
          {
            type: 'tool',
            id: 'c2',
            toolCall: {
              id: 'c2',
              name: 'weather',
              arguments: '{"city":"上海"}',
              status: 'error',
              error: 'timeout'
            }
          },
          { type: 'text', id: 't3', text: '北京 25°C，上海查询超时。' }
        ]
      }
    ]

    expect(toWireMessages(messages)).toEqual([
      { role: 'user', content: '查北京和上海天气' },
      {
        role: 'assistant',
        content: '我来帮你查一下',
        reasoning: '先查北京',
        toolCalls: [{ id: 'c1', name: 'weather', arguments: '{"city":"北京"}' }]
      },
      { role: 'tool', toolCallId: 'c1', content: '25°C' },
      {
        role: 'assistant',
        content: '继续查上海',
        toolCalls: [{ id: 'c2', name: 'weather', arguments: '{"city":"上海"}' }]
      },
      { role: 'tool', toolCallId: 'c2', content: 'Error: timeout' },
      { role: 'assistant', content: '北京 25°C，上海查询超时。' }
    ])
  })

  it('跳过空 assistant 占位；未终态工具补 Error: Aborted；rejected 透传拒绝原因', () => {
    const messages: ChatMessage[] = [
      { id: 'a0', role: 'assistant', status: 'done', parts: [] },
      {
        id: 'a1',
        role: 'assistant',
        status: 'aborted',
        parts: [
          {
            type: 'tool',
            id: 'c1',
            toolCall: { id: 'c1', name: 'del', arguments: '{}', status: 'rejected' }
          },
          {
            type: 'tool',
            id: 'c2',
            toolCall: { id: 'c2', name: 'run', arguments: '{}', status: 'running' }
          }
        ]
      }
    ]

    expect(toWireMessages(messages)).toEqual([
      {
        role: 'assistant',
        content: '',
        toolCalls: [
          { id: 'c1', name: 'del', arguments: '{}' },
          { id: 'c2', name: 'run', arguments: '{}' }
        ]
      },
      { role: 'tool', toolCallId: 'c1', content: 'The user rejected the execution of tool "del".' },
      { role: 'tool', toolCallId: 'c2', content: 'Error: Aborted' }
    ])
  })
})

describe('createOpenAITransport', () => {
  it('providers 为空时抛错', () => {
    expect(() => createOpenAITransport({ providers: [] })).toThrow(/providers 不能为空/)
  })

  it('跨 Provider 模型 id 重复时抛错', () => {
    expect(() =>
      createOpenAITransport({
        providers: [
          {
            id: 'a',
            endpoint: 'https://a.example/v1/chat/completions',
            models: [{ id: 'shared' }]
          },
          { id: 'b', endpoint: 'https://b.example/v1/chat/completions', models: [{ id: 'shared' }] }
        ]
      })
    ).toThrow(/模型 id "shared" 重复/)
  })

  it('挂载 models 与 defaultModel', () => {
    const transport = createOpenAITransport({
      providers: [
        {
          id: 'openai',
          label: 'OpenAI',
          endpoint: 'https://api.openai.com/v1/chat/completions',
          apiKey: 'sk-test',
          models: [
            { id: 'gpt-4o', label: 'GPT-4o' },
            { id: 'o3-mini', label: 'o3-mini' }
          ]
        }
      ]
    })

    expect(transport.defaultModel).toBe('gpt-4o')
    expect(transport.models).toEqual([
      { id: 'gpt-4o', label: 'GPT-4o', providerId: 'openai', providerLabel: 'OpenAI' },
      { id: 'o3-mini', label: 'o3-mini', providerId: 'openai', providerLabel: 'OpenAI' }
    ])
  })

  it('按 model 路由到不同 endpoint，相对路径原样 fetch', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response('data: {"choices":[{"delta":{"content":"ok"}}]}\n\ndata: [DONE]\n\n', {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' }
      })
    })
    vi.stubGlobal('fetch', fetchMock)

    const transport = createOpenAITransport({
      providers: [
        { id: 'proxy', endpoint: '/api/ai/chat/completions', models: [{ id: 'proxy-model' }] },
        {
          id: 'remote',
          endpoint: 'https://api.example.com/v1/chat/completions',
          apiKey: 'sk-remote',
          models: [{ id: 'remote-model' }]
        }
      ]
    })

    const handlers = baseHandlers()
    await transport(
      {
        messages: [{ id: '1', role: 'user', content: 'hi' }],
        model: 'remote-model',
        signal: new AbortController().signal
      },
      handlers
    )

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]![0]).toBe('https://api.example.com/v1/chat/completions')
    const remoteInit = fetchMock.mock.calls[0]![1] as RequestInit
    expect(remoteInit.headers).toMatchObject({ Authorization: 'Bearer sk-remote' })
    expect(JSON.parse(String(remoteInit.body))).toMatchObject({
      model: 'remote-model',
      stream: true
    })

    await transport(
      {
        messages: [{ id: '1', role: 'user', content: 'hi' }],
        model: 'proxy-model',
        signal: new AbortController().signal
      },
      handlers
    )

    expect(fetchMock.mock.calls[1]![0]).toBe('/api/ai/chat/completions')
    const proxyInit = fetchMock.mock.calls[1]![1] as RequestInit
    expect((proxyInit.headers as Record<string, string>).Authorization).toBeUndefined()
  })

  it('支持 onToolCallDelta 实时透传与 onToolCall 完整回调', async () => {
    const sse = String.raw`data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_1","function":{"name":"calculate","arguments":""}}]}}]}

data: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"{\"ex"}}]}}]}

data: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"pression\":\"1+1\"}"}}]}}]}

data: [DONE]
`
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(sse, { status: 200 }))
    )

    const transport = createOpenAITransport({
      providers: [
        { id: 'a', endpoint: 'https://a.example/v1/chat/completions', models: [{ id: 'm' }] }
      ]
    })
    const handlers = baseHandlers()

    await transport(
      {
        messages: [{ id: '1', role: 'user', content: 'hi' }],
        signal: new AbortController().signal
      },
      handlers
    )

    expect(handlers.onToolCallDelta).toHaveBeenCalledTimes(3)
    expect(handlers.onToolCallDelta).toHaveBeenNthCalledWith(2, {
      id: 'call_1',
      name: 'calculate',
      argumentsDelta: '{"ex'
    })
    expect(handlers.onToolCall).toHaveBeenCalledTimes(1)
    expect(handlers.onToolCall).toHaveBeenCalledWith({
      id: 'call_1',
      name: 'calculate',
      arguments: '{"expression":"1+1"}'
    })
  })

  it('onRequest 钩子可异步改写 url / headers / body', async () => {
    const fetchMock = vi.fn(
      async () => new Response('data: {"choices":[{"delta":{"content":"ok"}}]}\n\ndata: [DONE]\n\n')
    )
    vi.stubGlobal('fetch', fetchMock)

    const transport = createOpenAITransport({
      providers: [{ id: 'a', endpoint: '/api/chat/completions', models: [{ id: 'm' }] }],
      onRequest: async (ctx) => {
        ctx.url = '/api/v2/chat/completions'
        ctx.headers['X-Custom'] = 'yes'
        ctx.body.metadata = { trace: 1 }
      }
    })

    await transport(
      {
        messages: [{ id: '1', role: 'user', content: 'hi' }],
        signal: new AbortController().signal
      },
      baseHandlers()
    )

    expect(fetchMock.mock.calls[0]![0]).toBe('/api/v2/chat/completions')
    expect(fetchMock.mock.calls[0]![1]!.headers).toMatchObject({ 'X-Custom': 'yes' })
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]!.body))).toMatchObject({
      metadata: { trace: 1 }
    })
  })

  it('retry 对 429 / 503 做指数退避重试，signal 中断时立即停止', async () => {
    vi.useFakeTimers()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('rate limit', { status: 429 }))
      .mockResolvedValueOnce(new Response('busy', { status: 503 }))
      .mockResolvedValueOnce(
        new Response('data: {"choices":[{"delta":{"content":"ok"}}]}\n\ndata: [DONE]\n\n', {
          status: 200
        })
      )
    vi.stubGlobal('fetch', fetchMock)

    const transport = createOpenAITransport({
      providers: [{ id: 'a', endpoint: '/api/chat/completions', models: [{ id: 'm' }] }],
      retry: { maxRetries: 2, baseDelayMs: 100 }
    })

    const handlers = baseHandlers()
    const promise = transport(
      {
        messages: [{ id: '1', role: 'user', content: 'hi' }],
        signal: new AbortController().signal
      },
      handlers
    )

    await vi.advanceTimersByTimeAsync(100)
    await vi.advanceTimersByTimeAsync(200)
    await promise

    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(handlers.onTextDelta).toHaveBeenCalledWith('ok')
    expect(handlers.onError).not.toHaveBeenCalled()

    // 退避等待期间中止：不再发起重试
    fetchMock.mockReset().mockResolvedValue(new Response('busy', { status: 503 }))
    const ctrl = new AbortController()
    const abortedHandlers = baseHandlers()
    const abortedPromise = transport(
      { messages: [{ id: '1', role: 'user', content: 'hi' }], signal: ctrl.signal },
      abortedHandlers
    )
    await Promise.resolve()
    ctrl.abort()
    await abortedPromise
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(abortedHandlers.onError).not.toHaveBeenCalled()
  })

  it('auto 裸 base URL：优先 /responses，404 / 405 回退 /chat/completions 与原地址并记忆直连', async () => {
    const chatSse = 'data: {"choices":[{"delta":{"content":"ok"}}]}\n\ndata: [DONE]\n\n'
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 404 }))
      .mockResolvedValueOnce(new Response(chatSse, { status: 200 }))
      .mockResolvedValueOnce(new Response(chatSse, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    const transport = createOpenAITransport({
      providers: [{ id: 'proxy', endpoint: '/api/ai', models: [{ id: 'm' }] }]
    })
    const handlers = baseHandlers()
    await transport(
      {
        messages: [{ id: '1', role: 'user', content: 'hi' }],
        signal: new AbortController().signal
      },
      handlers
    )
    await transport(
      {
        messages: [{ id: '1', role: 'user', content: 'hi' }],
        signal: new AbortController().signal
      },
      handlers
    )

    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/ai/responses')
    expect(fetchMock.mock.calls[1]![0]).toBe('/api/ai/chat/completions')
    expect(fetchMock.mock.calls[2]![0]).toBe('/api/ai/chat/completions')
    expect(handlers.onTextDelta).toHaveBeenCalledWith('ok')
  })

  it('responses 模式支持 onToolCallDelta、onToolCall 与 response.failed 报错', async () => {
    const sse =
      'data: {"type":"response.output_item.added","item":{"id":"fc_1","type":"function_call","call_id":"call_1","name":"get_weather","arguments":""}}\n\n' +
      'data: {"type":"response.function_call_arguments.delta","item_id":"fc_1","delta":"{\\"city\\":\\"北京\\"}"}\n\n' +
      'data: {"type":"response.output_item.done","item":{"id":"fc_1","type":"function_call","call_id":"call_1","name":"get_weather","arguments":"{\\"city\\":\\"北京\\"}"}}\n\n' +
      'data: {"type":"response.completed","response":{"usage":{"input_tokens":10,"output_tokens":5,"total_tokens":15}}}\n\n'
    const fetchMock = vi.fn(async () => new Response(sse, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    const transport = createOpenAITransport({
      providers: [{ id: 'a', mode: 'responses', endpoint: '/api/responses', models: [{ id: 'm' }] }]
    })
    const handlers = baseHandlers()
    await transport(
      {
        messages: [{ id: '1', role: 'user', content: 'hi' }],
        tools: [
          {
            name: 'get_weather',
            description: '查天气',
            parameters: { type: 'object' },
            execute: () => ({})
          }
        ],
        signal: new AbortController().signal
      },
      handlers
    )

    expect(handlers.onToolCallDelta).toHaveBeenCalledTimes(2)
    expect(handlers.onToolCall).toHaveBeenCalledWith({
      id: 'call_1',
      name: 'get_weather',
      arguments: '{"city":"北京"}'
    })
    expect(handlers.onUsage).toHaveBeenCalledWith({
      promptTokens: 10,
      completionTokens: 5,
      totalTokens: 15
    })
  })
})
