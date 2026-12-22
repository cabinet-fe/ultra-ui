import { describe, expect, it } from 'vite-plus/test'

import type { ChatMessage, ChatToolCall } from '../../../chat/types'
import { buildTurns } from '../turn-model'

const isReply = (call: ChatToolCall) => call.name === 'askQuestion'

describe('buildTurns', () => {
  it('按 user 边界分组轮次，并兼容 assistant 开头的历史消息', () => {
    const messages: ChatMessage[] = [
      {
        id: 'a0',
        role: 'assistant',
        parts: [{ type: 'text', id: 'p0', text: '开场白' }],
        status: 'done'
      },
      { id: 'u1', role: 'user', content: '第一问' },
      {
        id: 'a1',
        role: 'assistant',
        parts: [{ type: 'text', id: 'p1', text: '第一答' }],
        status: 'done'
      }
    ]
    const turns = buildTurns(messages, { running: false, isReplyTool: isReply })
    expect(turns).toHaveLength(2)
    expect(turns[0]?.key).toBe('a0')
    expect(turns[0]?.userMsg).toBeUndefined()
    expect(turns[0]?.answerPreview).toBe('开场白')
    expect(turns[1]?.key).toBe('u1')
    expect(turns[1]?.isLast).toBe(true)
    expect(turns[1]?.answerPreview).toBe('第一答')
  })

  it('按 parts 有序切分步骤与主线块：普通工具进 steps，text 与 reply 工具交错进 blocks', () => {
    const messages: ChatMessage[] = [
      { id: 'u1', role: 'user', content: '执行任务' },
      {
        id: 'a1',
        role: 'assistant',
        status: 'streaming',
        parts: [
          { type: 'reasoning', id: 'r1', text: '分析中' },
          {
            type: 'tool',
            id: 'tp1',
            toolCall: { id: 't1', name: 'read', arguments: '{}', status: 'success' }
          },
          { type: 'text', id: 'txt1', text: '先说一句' },
          {
            type: 'tool',
            id: 'tp2',
            toolCall: { id: 'q1', name: 'askQuestion', arguments: '{}', status: 'running' }
          },
          { type: 'text', id: 'txt2', text: '再补充' },
          {
            type: 'tool',
            id: 'tp3',
            toolCall: { id: 't2', name: 'write', arguments: '{}', status: 'running' }
          }
        ]
      }
    ]

    const turns = buildTurns(messages, { running: true, isReplyTool: isReply })
    expect(turns).toHaveLength(1)
    const turn = turns[0]!
    expect(turn.live).toBe(true)
    expect(turn.segments).toHaveLength(2)
    expect(turn.segments[0]!.steps.map((s) => s.key)).toEqual(['r1', 't1'])
    expect(turn.segments[0]!.blocks.map((b) => `${b.kind}:${b.key}`)).toEqual([
      'text:txt1',
      'reply:q1',
      'text:txt2'
    ])
    expect(turn.segments[1]!.steps.map((s) => s.key)).toEqual(['t2'])
    expect(turn.segments[1]!.blocks).toEqual([])
  })

  it('轮次落定后收拢最终回复之前的所有步骤与中间块到单一过程容器', () => {
    const messages: ChatMessage[] = [
      { id: 'u1', role: 'user', content: '帮我建表' },
      {
        id: 'a1',
        role: 'assistant',
        status: 'done',
        parts: [
          { type: 'reasoning', id: 'r1', text: '先思考方案' },
          { type: 'text', id: 'txt1', text: '中间说明' },
          {
            type: 'tool',
            id: 'tp1',
            toolCall: { id: 'q1', name: 'askQuestion', arguments: '{}', status: 'success' }
          },
          {
            type: 'tool',
            id: 'tp2',
            toolCall: { id: 't1', name: 'bash', arguments: '{}', status: 'success' }
          },
          { type: 'text', id: 'txt2', text: '最终回复' }
        ]
      }
    ]

    const turns = buildTurns(messages, { running: false, isReplyTool: isReply })
    const turn = turns[0]!
    expect(turn.live).toBe(false)
    expect(turn.segments).toHaveLength(1)

    const seg = turn.segments[0]!
    expect(seg.steps.map((s) => s.key)).toEqual(['r1', 'q1', 't1'])
    expect(seg.processItems?.map((p) => `${p.kind}:${p.key}`)).toEqual([
      'reasoning:r1',
      'text:txt1',
      'reply:q1',
      'tool:t1'
    ])
    expect(seg.blocks.map((b) => `${b.kind}:${b.key}`)).toEqual(['text:txt2'])
    expect(turn.answerPreview).toBe('最终回复')
  })

  it('末条助手消息无正文且出错/中止时设置 tailStatusMsg 与 tailEndStatus', () => {
    const messages: ChatMessage[] = [
      { id: 'u1', role: 'user', content: '执行' },
      {
        id: 'a1',
        role: 'assistant',
        status: 'error',
        error: '工具超时',
        parts: [
          {
            type: 'tool',
            id: 'tp1',
            toolCall: { id: 't1', name: 'bash', arguments: '{}', status: 'error' }
          }
        ]
      }
    ]
    const turns = buildTurns(messages, { running: false, isReplyTool: isReply })
    const turn = turns[0]!
    expect(turn.tailStatusMsg?.id).toBe('a1')
    expect(turn.tailEndStatus).toBe('error')
    expect(turn.finalMsg?.id).toBe('a1')
  })

  it('历史已落定轮次通过 WeakMap 缓存返回同一对象引用，不随末轮流式重算', () => {
    const historyUser: ChatMessage = { id: 'u1', role: 'user', content: '历史问题' }
    const historyAssistant: ChatMessage = {
      id: 'a1',
      role: 'assistant',
      status: 'done',
      parts: [{ type: 'text', id: 'p1', text: '历史答复' }]
    }
    const liveUser: ChatMessage = { id: 'u2', role: 'user', content: '新问题' }
    const liveAssistant: ChatMessage = {
      id: 'a2',
      role: 'assistant',
      status: 'streaming',
      parts: [{ type: 'text', id: 'p2', text: '流式1' }]
    }

    const first = buildTurns([historyUser, historyAssistant, liveUser, liveAssistant], {
      running: true,
      isReplyTool: isReply
    })

    // 末轮流式追加 token
    liveAssistant.parts[0] = { type: 'text', id: 'p2', text: '流式1+2' }
    const second = buildTurns([historyUser, historyAssistant, liveUser, liveAssistant], {
      running: true,
      isReplyTool: isReply
    })

    expect(second[0]).toBe(first[0])
    expect(second[1]).not.toBe(first[1])
  })
})
