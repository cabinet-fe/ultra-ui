import { describe, expect, it } from 'vite-plus/test'

import { getMessageText, getMessageToolCalls } from '../../../chat/message-helpers'
import type { ChatMessage, ChatToolCall, ChatTransport } from '../../../chat/types'
import { useChat } from '../../../chat/use-chat'
import {
  createAskQuestionTool,
  createQuestionToolMeta,
  parseAskQuestionAnswers,
  parseAskQuestionItems,
  summarizeAskQuestions,
  type AskQuestionAnswer,
  type AskQuestionItem
} from '../ask-question'

const QUESTIONS: AskQuestionItem[] = [
  { question: '目标用户是谁？', options: ['开发者', '设计师'] },
  { question: '偏好什么风格？', options: ['简洁', '炫酷'] },
  { question: '还有什么补充？', placeholder: '例如：需要深色模式' }
]

describe('createAskQuestionTool（纯无头交互协议）', () => {
  it('execute 通过 ctx.requestInteraction 挂起，respondInteraction 提交后结果回灌下一轮', async () => {
    const seenRounds: ChatMessage[][] = []
    let round = 0

    const transport: ChatTransport = (req, handlers) => {
      round++
      seenRounds.push(req.messages)
      if (round === 1) {
        handlers.onToolCall?.({
          id: 'q1',
          name: 'askQuestion',
          arguments: JSON.stringify({ questions: QUESTIONS })
        })
      } else {
        handlers.onTextDelta('明白了')
      }
    }

    const askTool = createAskQuestionTool()
    const chat = useChat({ transport, builtinTools: [askTool] })

    chat.send('帮我做个页面')

    await new Promise((r) => setTimeout(r, 0))
    expect(chat.pendingInteractions.value).toHaveLength(1)
    const interaction = chat.pendingInteractions.value[0]!
    expect(interaction).toMatchObject({
      kind: 'question',
      callId: 'q1',
      payload: { questions: QUESTIONS, callId: 'q1' }
    })

    const answers: AskQuestionAnswer[] = [
      { question: '目标用户是谁？', answer: '开发者' },
      { question: '偏好什么风格？', answer: '简洁' },
      { question: '还有什么补充？', answer: '需要深色模式' }
    ]
    chat.respondInteraction(interaction.id, true, answers)

    await new Promise((r) => setTimeout(r, 10))
    expect(chat.running.value).toBe(false)
    expect(chat.pendingInteractions.value).toEqual([])
    expect(seenRounds).toHaveLength(2)

    const assistant = chat.messages.value[1]!
    expect(getMessageText(assistant)).toBe('明白了')
    const call = getMessageToolCalls(assistant)[0]!
    expect(call.status).toBe('success')
    expect(parseAskQuestionAnswers(call)).toEqual(answers)
  })

  it('用户取消（ok: false 且未 abort）时返回全 skipped 答案并继续下一轮', async () => {
    let round = 0
    const transport: ChatTransport = (_req, handlers) => {
      round++
      if (round === 1) {
        handlers.onToolCall?.({
          id: 'q1',
          name: 'askQuestion',
          arguments: JSON.stringify({ questions: QUESTIONS })
        })
      } else {
        handlers.onTextDelta('好的，我按默认方案处理')
      }
    }

    const chat = useChat({ transport, builtinTools: [createAskQuestionTool()] })

    chat.send('帮我做个页面')
    await new Promise((r) => setTimeout(r, 0))
    const interaction = chat.pendingInteractions.value[0]!
    chat.respondInteraction(interaction.id, false)

    await new Promise((r) => setTimeout(r, 10))
    const call = getMessageToolCalls(chat.messages.value[1]!)[0]!
    expect(call.status).toBe('success')
    expect(parseAskQuestionAnswers(call)).toEqual(
      QUESTIONS.map(({ question }) => ({ question, answer: '', skipped: true }))
    )
    expect(getMessageText(chat.messages.value[1]!)).toBe('好的，我按默认方案处理')
  })

  it('作答中 abort 时工具标记 Aborted 且清理挂起交互', async () => {
    const transport: ChatTransport = (_req, handlers) => {
      handlers.onToolCall?.({
        id: 'q1',
        name: 'askQuestion',
        arguments: JSON.stringify({ questions: [{ question: 'Q？' }] })
      })
    }

    const chat = useChat({ transport, builtinTools: [createAskQuestionTool()] })

    chat.send('提个问')
    await new Promise((r) => setTimeout(r, 0))
    expect(chat.pendingInteractions.value).toHaveLength(1)

    chat.abort()
    await new Promise((r) => setTimeout(r, 10))

    expect(chat.running.value).toBe(false)
    expect(chat.pendingInteractions.value).toEqual([])
    expect(chat.messages.value[1]).toMatchObject({ role: 'assistant', status: 'aborted' })
    expect(getMessageToolCalls(chat.messages.value[1]!)[0]).toMatchObject({
      status: 'error',
      error: 'Aborted'
    })
  })

  it('summarizeAskQuestions / parseAskQuestionItems / createQuestionToolMeta 纯函数工作正常', () => {
    expect(summarizeAskQuestions({ questions: [{ question: '单题问题？' }] })).toBe('单题问题？')
    expect(
      summarizeAskQuestions({
        questions: [{ question: '第一题？' }, { question: '第二题？' }, { question: '第三题？' }]
      })
    ).toBe('第一题？ 等 3 个问题')
    expect(summarizeAskQuestions({ questions: [{ header: '技术栈', question: '' }] })).toBe(
      '技术栈'
    )
    expect(summarizeAskQuestions(undefined)).toBe('')

    const toolCall: ChatToolCall = {
      id: 'q1',
      name: 'askQuestion',
      arguments: JSON.stringify({ questions: [{ question: '颜色？', options: ['红', '蓝'] }] }),
      status: 'success',
      result: JSON.stringify({ answers: [{ question: '颜色？', answer: '蓝' }] })
    }
    expect(parseAskQuestionItems(toolCall)).toEqual([{ question: '颜色？', options: ['红', '蓝'] }])
    expect(parseAskQuestionAnswers(toolCall)).toEqual([{ question: '颜色？', answer: '蓝' }])

    const meta = createQuestionToolMeta({ name: 'ask_user', label: '请回答' })
    expect(meta.name).toBe('ask_user')
    expect(meta.label).toBe('请回答')
    expect(meta.renderTo).toBe('reply')
    expect(meta.summarize?.({ questions: [{ question: '你好？' }] }, toolCall)).toBe('你好？')
  })
})
