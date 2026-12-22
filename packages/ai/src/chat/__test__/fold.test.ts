import { describe, expect, it } from 'vite-plus/test'

import { createFoldState, foldSessionEvent } from '../fold'
import { getMessageReasoning, getMessageText, getMessageToolCalls } from '../message-helpers'
import type { ChatSessionEvent } from '../session'
import type { ChatAssistantMessage, ChatReasoningPart } from '../types'

const foldAll = (events: ChatSessionEvent[]) => events.reduce(foldSessionEvent, createFoldState())

describe('foldSessionEvent (v3 parts)', () => {
  it('user/message 按服务端回显追加，不制造本地占位', () => {
    const state = foldAll([{ type: 'user/message', messageId: 'u1', seq: 1, content: '你好' }])
    expect(state.messages).toEqual([{ id: 'u1', role: 'user', content: '你好' }])
  })

  it('assistant/chunk 按 messageId 累积 text 与 reasoning part，不无意义克隆 projections', () => {
    const s0 = createFoldState()
    const s1 = foldSessionEvent(s0, {
      type: 'assistant/chunk',
      messageId: 'a1',
      seq: 1,
      delta: '',
      reasoningDelta: '想'
    })
    const s2 = foldSessionEvent(s1, {
      type: 'assistant/chunk',
      messageId: 'a1',
      seq: 2,
      delta: '',
      reasoningDelta: '一下'
    })
    const s3 = foldSessionEvent(s2, {
      type: 'assistant/chunk',
      messageId: 'a1',
      seq: 3,
      delta: '你'
    })
    const s4 = foldSessionEvent(s3, {
      type: 'assistant/chunk',
      messageId: 'a1',
      seq: 4,
      delta: '好'
    })

    // chunk 路径不无意义重建 projections 对象引用
    expect(s4.projections).toBe(s0.projections)
    expect(s4.messages).toHaveLength(1)
    const msg = s4.messages[0] as ChatAssistantMessage
    expect(msg.status).toBe('streaming')
    expect(getMessageReasoning(msg)).toBe('想一下')
    expect(getMessageText(msg)).toBe('你好')
    // 正文到达后自动封口思考 part 并计算 durationMs
    const reasoningPart = msg.parts[0] as ChatReasoningPart
    expect(reasoningPart.type).toBe('reasoning')
    expect(reasoningPart.streaming).toBe(false)
    expect(typeof reasoningPart.durationMs).toBe('number')
  })

  it('assistant/message 定稿内容与状态，支持直接传 parts 或兼容平面字段', () => {
    const state = foldAll([
      { type: 'assistant/chunk', messageId: 'a1', seq: 1, delta: '草' },
      {
        type: 'assistant/message',
        messageId: 'a1',
        seq: 2,
        content: '你好世界',
        reasoning: '想完了'
      }
    ])
    const msg = state.messages[0] as ChatAssistantMessage
    expect(msg.status).toBe('done')
    expect(getMessageText(msg)).toBe('你好世界')
    expect(getMessageReasoning(msg)).toBe('想完了')

    const withParts = foldAll([
      {
        type: 'assistant/message',
        messageId: 'a2',
        seq: 1,
        parts: [
          {
            type: 'reasoning',
            id: 'r1',
            text: '思考',
            streaming: true,
            startedAt: Date.now() - 50
          },
          { type: 'text', id: 't1', text: '正文' }
        ]
      }
    ])
    const msg2 = withParts.messages[0] as ChatAssistantMessage
    expect(msg2.status).toBe('done')
    expect((msg2.parts[0] as ChatReasoningPart).streaming).toBe(false)
    expect(getMessageText(msg2)).toBe('正文')
  })

  it('history 的 assistant/message 不把流式消息降级为 done、不用更短快照覆盖内容', () => {
    const lagging = foldAll([
      { type: 'assistant/chunk', messageId: 'a1', seq: 1, delta: '命令输出' },
      { type: 'assistant/message', messageId: 'a1', content: '', history: true }
    ])
    expect((lagging.messages[0] as ChatAssistantMessage).status).toBe('streaming')
    expect(getMessageText(lagging.messages[0]!)).toBe('命令输出')

    const ahead = foldAll([
      { type: 'assistant/chunk', messageId: 'a1', seq: 1, delta: '命令' },
      { type: 'assistant/message', messageId: 'a1', content: '命令输出为 slow-done', history: true }
    ])
    expect((ahead.messages[0] as ChatAssistantMessage).status).toBe('streaming')
    expect(getMessageText(ahead.messages[0]!)).toBe('命令输出为 slow-done')

    const seeded = foldAll([
      { type: 'assistant/message', messageId: 'a2', content: '历史答复', history: true }
    ])
    expect((seeded.messages[0] as ChatAssistantMessage).status).toBe('done')
    expect(getMessageText(seeded.messages[0]!)).toBe('历史答复')
  })

  it('tool/call-delta 流式创建与增量累积，tool/call 定稿为 pending 并保留 parts 顺序', () => {
    const view = { preview: 'ls' }
    const state = foldAll([
      { type: 'assistant/chunk', messageId: 'a1', seq: 1, delta: '先说一句' },
      { type: 'tool/call-delta', callId: 'c1', name: 'bash', argumentsDelta: '{"cmd":' },
      { type: 'tool/call-delta', callId: 'c1', argumentsDelta: '"ls"}' },
      { type: 'tool/call', callId: 'c1', name: 'bash', arguments: '{"cmd":"ls"}', seq: 2, view },
      {
        type: 'assistant/message',
        messageId: 'a1',
        seq: 3,
        content: '先说一句',
        toolCalls: [{ id: 'c1', name: 'bash', arguments: '{"cmd":"ls"}', status: 'success' }]
      }
    ])

    const msg = state.messages[0] as ChatAssistantMessage
    expect(msg.parts.map((p) => p.type)).toEqual(['text', 'tool'])
    expect(getMessageToolCalls(msg)[0]).toMatchObject({
      id: 'c1',
      name: 'bash',
      arguments: '{"cmd":"ls"}',
      status: 'success',
      view
    })
  })

  it('tool/result 按 callId 更新 status / result / error / view 与 durationMs', () => {
    const state = foldAll([
      { type: 'tool/call', callId: 'c1', name: 'bash', arguments: '{}', seq: 1, view: { step: 1 } },
      {
        type: 'tool/result',
        callId: 'c1',
        status: 'error',
        result: 'out',
        error: 'boom',
        seq: 2,
        view: { step: 2 }
      }
    ])
    const call = getMessageToolCalls(state.messages[0]!)[0]!
    expect(call).toMatchObject({
      id: 'c1',
      status: 'error',
      result: 'out',
      error: 'boom',
      view: { step: 2 }
    })
    expect(typeof call.durationMs).toBe('number')
  })

  it('无正文工具直接挂进普通 ChatAssistantMessage（无 tool-host: 前缀），finish / error 统一落定终态', () => {
    const doneState = foldAll([
      { type: 'tool/call', callId: 'c1', name: 'bash', arguments: '{}', seq: 1 },
      { type: 'finish' }
    ])
    const doneMsg = doneState.messages[0] as ChatAssistantMessage
    expect(doneMsg.id.startsWith('tool-host:')).toBe(false)
    expect(doneMsg.status).toBe('done')
    expect(getMessageToolCalls(doneMsg)).toHaveLength(1)

    const errState = foldAll([
      { type: 'tool/call', callId: 'c2', name: 'bash', arguments: '{}', seq: 1 },
      { type: 'error', code: 'boom', message: '出错了' }
    ])
    const errMsg = errState.messages[0] as ChatAssistantMessage
    expect(errMsg.status).toBe('error')
    expect(errMsg.error).toBe('出错了')
    expect(errState.error).toEqual({ code: 'boom', message: '出错了' })
  })

  it('新 user 轮的 tool/call 不跨过 user 挂到上一轮 assistant', () => {
    const state = foldAll([
      { type: 'assistant/chunk', messageId: 'a1', seq: 1, delta: '第一轮答复' },
      { type: 'user/message', messageId: 'u1', seq: 2, content: '再问一次' },
      { type: 'tool/call', callId: 'c2', name: 'bash', arguments: '{}', seq: 3 }
    ])
    expect(getMessageToolCalls(state.messages[0]!)).toEqual([])
    expect(state.messages).toHaveLength(3)
    expect(getMessageToolCalls(state.messages[2]!)).toEqual([
      expect.objectContaining({ id: 'c2', status: 'pending' })
    ])
  })

  it('queue/snapshot 与 jobs/snapshot 整体替换', () => {
    const state = foldAll([
      { type: 'queue/snapshot', items: [{ id: 'q1', content: '旧' }] },
      {
        type: 'jobs/snapshot',
        jobs: [{ id: 'j1', kind: 'bash', label: '旧作业', status: 'running' }]
      },
      { type: 'queue/snapshot', items: [{ id: 'q2', content: '新' }] },
      { type: 'jobs/snapshot', jobs: [{ id: 'j2', kind: 'web', label: '新作业', status: 'done' }] }
    ])
    expect(state.queue).toEqual([{ id: 'q2', content: '新' }])
    expect(state.jobs).toEqual([{ id: 'j2', kind: 'web', label: '新作业', status: 'done' }])
  })

  it('projection：tokenUsage 累加、lastRequestUsage 覆写、title 取出、其余进 projections', () => {
    const state = foldAll([
      {
        type: 'projection',
        key: 'tokenUsage',
        seq: 1,
        value: { promptTokens: 1, completionTokens: 2, totalTokens: 3 }
      },
      {
        type: 'projection',
        key: 'tokenUsage',
        seq: 2,
        value: { promptTokens: 4, completionTokens: 5, totalTokens: 9 }
      },
      {
        type: 'projection',
        key: 'lastRequestUsage',
        seq: 3,
        value: { promptTokens: 4, completionTokens: 5, totalTokens: 9 }
      },
      { type: 'projection', key: 'title', seq: 4, value: '会话标题' },
      { type: 'projection', key: 'extra', seq: 5, value: { n: 1 } }
    ])
    expect(state.tokenUsage).toEqual({ promptTokens: 5, completionTokens: 7, totalTokens: 12 })
    expect(state.lastRequestUsage).toEqual({ promptTokens: 4, completionTokens: 5, totalTokens: 9 })
    expect(state.title).toBe('会话标题')
    expect(state.projections).toEqual({ extra: { n: 1 } })
    expect(state.projections).not.toHaveProperty('title')
    expect(state.projections).not.toHaveProperty('tokenUsage')
    expect(state.projections).not.toHaveProperty('lastRequestUsage')
  })

  it('乱序 seq 不覆盖已应用事件', () => {
    const applied = foldSessionEvent(createFoldState(), {
      type: 'user/message',
      messageId: 'u2',
      seq: 2,
      content: '后到的先到'
    })
    const skipped = foldSessionEvent(applied, {
      type: 'user/message',
      messageId: 'u1',
      seq: 1,
      content: '乱序应丢弃'
    })
    expect(skipped).toBe(applied)
    expect(skipped.messages).toEqual([{ id: 'u2', role: 'user', content: '后到的先到' }])
    expect(skipped.lastSeq).toBe(2)
  })

  it('approval 与 question 统一进入 pendingInteractions，resolved 按结果收口', () => {
    const state = foldAll([
      { type: 'tool/call', callId: 'c1', name: 'rm', arguments: '{}', seq: 1 },
      {
        type: 'approval/requested',
        approvalId: 'ap1',
        toolName: 'rm',
        callId: 'c1',
        rpcId: 'rpc-ap1'
      },
      { type: 'tool/call', callId: 'c2', name: 'ask_user', arguments: '{}', seq: 2 },
      {
        type: 'question/requested',
        rpcId: 'rpc-q1',
        callId: 'c2',
        questions: [{ question: '选一个', options: ['A', 'B'] }]
      }
    ])

    expect(state.pendingInteractions).toHaveLength(2)
    expect(state.pendingInteractions[0]).toMatchObject({
      id: 'rpc-ap1',
      kind: 'approval',
      callId: 'c1',
      payload: { approvalId: 'ap1', toolName: 'rm', callId: 'c1' }
    })
    expect(state.pendingInteractions[1]).toMatchObject({
      id: 'rpc-q1',
      kind: 'question',
      callId: 'c2'
    })
    expect(getMessageToolCalls(state.messages[0]!)[0]?.status).toBe('awaiting-confirm')
    expect(state.questionCalls.c2).toEqual([{ question: '选一个', options: ['A', 'B'] }])

    const resolved = foldSessionEvent(
      foldSessionEvent(state, {
        type: 'approval/resolved',
        approvalId: 'ap1',
        outcome: 'rejected'
      }),
      { type: 'question/resolved', questionRpcId: 'rpc-q1', outcome: 'cancelled' }
    )
    expect(resolved.pendingInteractions).toEqual([])
    expect(getMessageToolCalls(resolved.messages[0]!)[0]?.status).toBe('rejected')
    expect(getMessageToolCalls(resolved.messages[0]!)[1]).toMatchObject({
      id: 'c2',
      status: 'error',
      error: '已取消'
    })

    // 已成功落定的工具调用不被晚到的 cancelled 覆盖
    const settled = foldAll([
      { type: 'tool/call', callId: 'c3', name: 'ask_user', arguments: '{}', seq: 1 },
      {
        type: 'question/requested',
        rpcId: 'rpc-q2',
        callId: 'c3',
        questions: [{ question: 'Q2' }]
      },
      { type: 'tool/result', callId: 'c3', status: 'success', result: 'ok', seq: 2 },
      { type: 'question/resolved', questionRpcId: 'rpc-q2', outcome: 'cancelled' }
    ])
    expect(getMessageToolCalls(settled.messages[0]!)[0]).toMatchObject({
      id: 'c3',
      status: 'success',
      result: 'ok'
    })
  })
})
