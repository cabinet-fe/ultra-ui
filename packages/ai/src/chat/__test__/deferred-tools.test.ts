import { describe, expect, it, vi } from 'vite-plus/test'

import { CALL_TOOL_NAME, SEARCH_TOOLS_NAME, searchDeferredTools } from '../deferred-tools'
import type { ChatTool, ChatTransport } from '../types'
import { useChat } from '../use-chat'

describe('searchDeferredTools', () => {
  const deferredTools: ChatTool[] = [
    {
      name: 'deleteFile',
      label: '删除文件',
      description: '删除指定路径的本地文件',
      parameters: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] },
      execute: () => ({ ok: true })
    },
    {
      name: 'getWeather',
      label: '查天气',
      description: '查询城市实时天气',
      parameters: { type: 'object', properties: { city: { type: 'string' } }, required: ['city'] },
      execute: () => ({ temp: 25 })
    }
  ]

  it('空查询返回全部延迟工具的名称与简介（不展开 parameters）', () => {
    expect(searchDeferredTools(deferredTools, '')).toEqual([
      { name: 'deleteFile', description: '删除指定路径的本地文件' },
      { name: 'getWeather', description: '查询城市实时天气' }
    ])
  })

  it('关键词检索按匹配度排序并返回完整 parameters Schema', () => {
    expect(searchDeferredTools(deferredTools, '删除 文件')).toEqual([
      {
        name: 'deleteFile',
        description: '删除指定路径的本地文件',
        parameters: deferredTools[0]!.parameters
      }
    ])
    expect(searchDeferredTools(deferredTools, 'getWeather')).toEqual([
      {
        name: 'getWeather',
        description: '查询城市实时天气',
        parameters: deferredTools[1]!.parameters
      }
    ])
  })

  it('支持无空格中文分词与未命中时兜底返回全部工具摘要', () => {
    expect(searchDeferredTools(deferredTools, '数学计算')).toEqual([
      { name: 'deleteFile', description: '删除指定路径的本地文件' },
      { name: 'getWeather', description: '查询城市实时天气' }
    ])
    expect(searchDeferredTools(deferredTools, '删除本地文件')).toEqual([
      {
        name: 'deleteFile',
        description: '删除指定路径的本地文件',
        parameters: deferredTools[0]!.parameters
      }
    ])
  })
})

describe('useChat deferred tools', () => {
  it('存在 defer 工具时顶层 tools 固定暴露核心工具 + search_tools + call_tool，并在执行后保持不变', async () => {
    const seenToolNames: string[][] = []
    let round = 0

    const transport: ChatTransport = async (req, handlers) => {
      seenToolNames.push((req.tools ?? []).map((t) => t.name))
      round++
      if (round === 1) {
        handlers.onToolCall?.({
          id: 'tc-1',
          name: SEARCH_TOOLS_NAME,
          arguments: JSON.stringify({ query: '天气' })
        })
      } else if (round === 2) {
        handlers.onToolCall?.({
          id: 'tc-2',
          name: CALL_TOOL_NAME,
          arguments: JSON.stringify({ name: 'getWeather', arguments: { city: '北京' } })
        })
      } else {
        handlers.onTextDelta('北京 25°C')
      }
    }

    const coreTool: ChatTool = {
      name: 'calculate',
      description: '计算数学表达式',
      parameters: { type: 'object' },
      execute: () => ({ result: 42 })
    }
    const weatherExecute = vi.fn(() => ({ city: '北京', temp: 25 }))
    const deferredWeather: ChatTool = {
      name: 'getWeather',
      label: '查天气',
      description: '查询城市实时天气',
      parameters: { type: 'object', properties: { city: { type: 'string' } } },
      defer: true,
      execute: weatherExecute
    }

    const chat = useChat({ transport, tools: [coreTool, deferredWeather] })
    chat.send('北京天气')
    await vi.waitFor(() => expect(chat.running.value).toBe(false))

    // 每轮顶层 tools 数组完全恒定，避免破坏前缀缓存
    expect(seenToolNames).toEqual([
      ['calculate', SEARCH_TOOLS_NAME, CALL_TOOL_NAME],
      ['calculate', SEARCH_TOOLS_NAME, CALL_TOOL_NAME],
      ['calculate', SEARCH_TOOLS_NAME, CALL_TOOL_NAME]
    ])
    expect(weatherExecute).toHaveBeenCalledWith({ city: '北京' }, expect.anything())
  })

  it('call_tool 转发 needsConfirm / terminal / 未知工具错误均按目标工具行为处理', async () => {
    let round = 0
    const transport: ChatTransport = async (_req, handlers) => {
      round++
      if (round === 1) {
        handlers.onToolCall?.({
          id: 'tc-unknown',
          name: CALL_TOOL_NAME,
          arguments: JSON.stringify({ name: 'nonExistent', arguments: {} })
        })
      } else if (round === 2) {
        handlers.onToolCall?.({
          id: 'tc-del',
          name: CALL_TOOL_NAME,
          arguments: JSON.stringify({ name: 'deleteFile', arguments: { path: '/tmp/app.log' } })
        })
      } else {
        handlers.onTextDelta('已处理')
      }
    }

    const delExecute = vi.fn(() => ({ deleted: '/tmp/app.log' }))
    const chat = useChat({
      transport,
      tools: [
        {
          name: 'deleteFile',
          description: '删除文件',
          parameters: { type: 'object' },
          needsConfirm: true,
          defer: true,
          execute: delExecute
        }
      ]
    })

    chat.send('删除文件')
    await vi.waitFor(() => expect(chat.pendingInteractions.value).toHaveLength(1))

    // 审批横幅显示真实目标工具名，而不是 call_tool
    expect(chat.pendingInteractions.value[0]).toMatchObject({
      kind: 'approval',
      callId: 'tc-del',
      payload: { toolName: 'deleteFile' }
    })

    // 拒绝后标记为 rejected，不执行原工具
    chat.respondInteraction(chat.pendingInteractions.value[0]!.id, false)
    await vi.waitFor(() => expect(chat.running.value).toBe(false))

    expect(delExecute).not.toHaveBeenCalled()
    const assistant = chat.messages.value.find((m) => m.role === 'assistant')
    const unknownCall = assistant?.parts.find((p) => p.type === 'tool' && p.id === 'tc-unknown')
    const delCall = assistant?.parts.find((p) => p.type === 'tool' && p.id === 'tc-del')
    expect(unknownCall?.type === 'tool' && unknownCall.toolCall.status).toBe('error')
    expect(unknownCall?.type === 'tool' && unknownCall.toolCall.error).toContain('nonExistent')
    expect(delCall?.type === 'tool' && delCall.toolCall.status).toBe('rejected')
  })

  it('call_tool 执行 terminal: true 延迟工具成功后直接结束对话', async () => {
    let rounds = 0
    const transport: ChatTransport = async (_req, handlers) => {
      rounds++
      handlers.onToolCall?.({
        id: 'tc-term',
        name: CALL_TOOL_NAME,
        arguments: JSON.stringify({ name: 'showCard', arguments: { title: 'ok' } })
      })
    }

    const chat = useChat({
      transport,
      tools: [
        {
          name: 'showCard',
          description: '展示卡片',
          parameters: { type: 'object' },
          terminal: true,
          defer: true,
          execute: () => ({ shown: true })
        }
      ]
    })

    chat.send('展示卡片')
    await vi.waitFor(() => expect(chat.running.value).toBe(false))
    expect(rounds).toBe(1)
  })
})
