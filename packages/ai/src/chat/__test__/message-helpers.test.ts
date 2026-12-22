import { describe, expect, it } from 'vite-plus/test'

import {
  addTokenUsage,
  createAssistantMessage,
  createUserMessage,
  getMessageReasoning,
  getMessageText,
  getMessageToolCalls,
  isToolAborted,
  parseToolArgs,
  parseToolResult,
  serializeResult,
  uid
} from '../message-helpers'
import type { ChatAssistantMessage, ChatToolCall } from '../types'

describe('message-helpers', () => {
  it('uid 生成唯一非空字符串', () => {
    const a = uid()
    const b = uid()
    expect(a).toBeTruthy()
    expect(b).toBeTruthy()
    expect(a).not.toBe(b)
  })

  it('getMessageText / getMessageReasoning / getMessageToolCalls 按角色与 parts 聚合', () => {
    const user = createUserMessage('你好')
    expect(getMessageText(user)).toBe('你好')
    expect(getMessageReasoning(user)).toBe('')
    expect(getMessageToolCalls(user)).toEqual([])

    const call: ChatToolCall = {
      id: 'c1',
      name: 'bash',
      arguments: '{"cmd":"ls"}',
      status: 'done' as never
    }
    const assistant: ChatAssistantMessage = createAssistantMessage(
      [
        { type: 'reasoning', id: 'r1', text: '先想' },
        { type: 'text', id: 't1', text: '前文' },
        { type: 'tool', id: 'c1', toolCall: call },
        { type: 'reasoning', id: 'r2', text: '再想' },
        { type: 'text', id: 't2', text: '后文' }
      ],
      'done'
    )

    expect(getMessageText(assistant)).toBe('前文后文')
    expect(getMessageReasoning(assistant)).toBe('先想再想')
    expect(getMessageToolCalls(assistant)).toEqual([call])
  })

  it('parseToolArgs 带首尾快路径，半截流式 JSON 零抛错返回 undefined', () => {
    expect(parseToolArgs(undefined)).toBeUndefined()
    expect(parseToolArgs('')).toBeUndefined()
    expect(parseToolArgs('{"city":"北')).toBeUndefined()
    expect(parseToolArgs('plain text')).toBeUndefined()
    expect(parseToolArgs('{invalid}')).toBeUndefined()
    expect(parseToolArgs('{"city":"北京"}')).toEqual({ city: '北京' })
    expect(parseToolArgs('[1,2,3]')).toEqual([1, 2, 3])
  })

  it('parseToolResult JSON 成功返回解析值，否则原样返回字符串', () => {
    expect(parseToolResult(undefined)).toBeUndefined()
    expect(parseToolResult('')).toBe('')
    expect(parseToolResult('{"ok":true}')).toEqual({ ok: true })
    expect(parseToolResult('42')).toBe(42)
    expect(parseToolResult('false')).toBe(false)
    expect(parseToolResult('null')).toBeNull()
    expect(parseToolResult('plain output')).toBe('plain output')
  })

  it('isToolAborted / serializeResult / addTokenUsage', () => {
    expect(
      isToolAborted({ id: '1', name: 'a', arguments: '{}', status: 'error', error: 'Aborted' })
    ).toBe(true)
    expect(
      isToolAborted({ id: '1', name: 'a', arguments: '{}', status: 'error', error: 'boom' })
    ).toBe(false)
    expect(serializeResult('raw')).toBe('raw')
    expect(serializeResult({ a: 1 })).toBe('{"a":1}')
    expect(serializeResult(undefined)).toBe('null')

    expect(
      addTokenUsage(
        { promptTokens: 10, completionTokens: 5, totalTokens: 15, cacheHitTokens: 4 },
        { promptTokens: 20, completionTokens: 3, totalTokens: 23, cacheMissTokens: 8 }
      )
    ).toEqual({
      promptTokens: 30,
      completionTokens: 8,
      totalTokens: 38,
      cacheHitTokens: 4,
      cacheMissTokens: 8
    })
  })
})
