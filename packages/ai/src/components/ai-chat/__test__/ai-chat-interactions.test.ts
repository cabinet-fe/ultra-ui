// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { nextTick, ref } from 'vue'

import {
  defineTool,
  type ChatAssistantMessage,
  type ChatMessage,
  type ChatTransport
} from '../../../chat/types'
import { cleanupMountedChats, expandStepGroup, mountAiChat } from './_helpers'

afterEach(() => {
  cleanupMountedChats()
})

describe('UAiChat Interactions', () => {
  it('client needsConfirm 审批停靠在 .u-ai-chat__dock，流内不重复渲染确认按钮且不强行展开步骤行', async () => {
    const executed = vi.fn(() => ({ removed: true }))
    const deleteTool = defineTool<{ path: string }, { removed: boolean }>({
      name: 'deleteFile',
      label: '删除文件',
      description: '删除指定文件',
      parameters: {},
      needsConfirm: true,
      execute: executed
    })

    let round = 0
    const transport: ChatTransport = (_req, handlers) => {
      round++
      if (round === 1) {
        handlers.onToolCall?.({
          id: 'call-del',
          name: 'deleteFile',
          arguments: JSON.stringify({ path: '/tmp/old.log' })
        })
        return
      }
      handlers.onTextDelta('文件已安全删除。')
    }

    const { host, chat } = mountAiChat({ transport, tools: [deleteTool] })
    chat.value?.send('删掉旧日志')

    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-chat__dock .u-ai-approval-banner__card')).toBeTruthy()
    })

    // 停靠区展示工具名与参数摘要
    expect(
      host.querySelector('.u-ai-chat__dock .u-ai-approval-banner__reason')?.textContent
    ).toContain('删除文件 · /tmp/old.log')
    // 步骤行保持折叠，不强行展开；手动展开后流内工具卡不重复渲染审批按钮，仅显示待确认提示
    expect(host.querySelector('.u-ai-step-group__bar')?.getAttribute('aria-expanded')).toBe('false')
    await expandStepGroup(host)
    expect(host.querySelector('.u-ai-tool-call__confirm')).toBeFalsy()
    expect(host.querySelector('.u-ai-tool-call__confirm-hint')?.textContent).toContain('待确认')
    expect(executed).not.toHaveBeenCalled()

    // 点击停靠区「批准」执行并继续生成
    const approveBtn = [
      ...host.querySelectorAll<HTMLButtonElement>(
        '.u-ai-chat__dock .u-ai-approval-banner__actions button'
      )
    ].find((b) => b.textContent?.includes('批准'))!
    approveBtn.click()

    await vi.waitFor(() => {
      expect(executed).toHaveBeenCalledWith({ path: '/tmp/old.log' }, expect.anything())
      expect(host.querySelector('.u-ai-chat__dock')).toBeFalsy()
      expect(host.querySelector('.u-ai-md')?.textContent).toContain('文件已安全删除。')
    })
  })

  it('内置 askQuestion 停靠在 .u-ai-chat__dock 且流内不重复渲染表单，提交后摘要原位保留并回灌模型', async () => {
    const toolResultsSeen: string[] = []
    let round = 0
    const transport: ChatTransport = (req, handlers) => {
      round++
      if (round === 1) {
        handlers.onTextDelta('开始前需要确认部署环境：')
        handlers.onToolCall?.({
          id: 'call-ask',
          name: 'askQuestion',
          arguments: JSON.stringify({
            questions: [{ question: '选择目标环境？', options: ['Staging', 'Production'] }]
          })
        })
        return
      }
      const assistant = req.messages.find((m): m is ChatAssistantMessage => m.role === 'assistant')
      const askPart = assistant?.parts.find(
        (p) => p.type === 'tool' && p.toolCall.id === 'call-ask'
      )
      if (askPart?.type === 'tool' && askPart.toolCall.result) {
        toolResultsSeen.push(askPart.toolCall.result)
      }
      handlers.onTextDelta('好的，将发布至 Staging。')
    }

    const { host, chat } = mountAiChat({ transport })
    chat.value?.send('帮我发布')

    // 待答态提问卡仅停靠在 .u-ai-chat__dock，流内 reply-tool 不重复渲染提问表单
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-chat__dock .u-ai-question-card')).toBeTruthy()
    })
    expect(host.querySelector('.u-ai-chat__dock .u-ai-question-card__q')?.textContent).toContain(
      '选择目标环境？'
    )
    expect(host.querySelector('.u-ai-message-list__reply-tool .u-ai-question-card')).toBeFalsy()

    // 在停靠区选中选项并提交
    const opts = host.querySelectorAll<HTMLElement>('.u-ai-chat__dock .u-ai-question-card__opt')
    opts[0]!.click()
    await nextTick()
    const submitBtn = [
      ...host.querySelectorAll<HTMLButtonElement>(
        '.u-ai-chat__dock .u-ai-question-card__actions button'
      )
    ].find((b) => b.textContent?.includes('提交'))!
    submitBtn.click()

    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-chat__dock')).toBeFalsy()
      const mds = [...host.querySelectorAll('.u-ai-md')]
      expect(mds.at(-1)?.textContent).toContain('好的，将发布至 Staging。')
    })

    // 提交后回答摘要原位保留在流内，且结构化 answers 已回灌给模型
    const inlineCard = host.querySelector('.u-ai-message-list__reply-tool .u-ai-question-card')
    expect(inlineCard?.querySelector('.u-ai-question-card__head')?.textContent).toContain('已回答')
    expect(inlineCard?.querySelector('.u-ai-question-card__result-a')?.textContent).toContain(
      'Staging'
    )
    expect(JSON.parse(toolResultsSeen[0]!)).toEqual({
      answers: [{ question: '选择目标环境？', answer: 'Staging' }]
    })
  })

  it('连续多个并行审批并发响应不丢包，允许与拒绝各自准确收敛', async () => {
    const execA = vi.fn(() => 'A-done')
    const execB = vi.fn(() => 'B-done')

    const toolA = defineTool({
      name: 'opA',
      label: '操作A',
      description: 'A',
      parameters: {},
      parallel: true,
      needsConfirm: true,
      execute: execA
    })
    const toolB = defineTool({
      name: 'opB',
      label: '操作B',
      description: 'B',
      parameters: {},
      parallel: true,
      needsConfirm: true,
      execute: execB
    })

    const messages = ref<ChatMessage[]>([])
    let round = 0
    const transport: ChatTransport = (_req, handlers) => {
      round++
      if (round === 1) {
        handlers.onToolCall?.({ id: 'ca', name: 'opA', arguments: '{}' })
        handlers.onToolCall?.({ id: 'cb', name: 'opB', arguments: '{}' })
        return
      }
      handlers.onTextDelta('已按审批结果处理')
    }

    const { host, chat } = mountAiChat({ transport, tools: [toolA, toolB], messages })
    chat.value?.send('执行两个敏感操作')

    await vi.waitFor(() => {
      expect(host.querySelectorAll('.u-ai-chat__dock .u-ai-approval-banner__card')).toHaveLength(2)
      expect(chat.value?.pendingInteractions).toHaveLength(2)
    })

    const [first, second] = chat.value!.pendingInteractions
    // 同步连续并发响应两条审批（第一条允许，第二条拒绝）
    chat.value?.respondInteraction(first!.id, true)
    chat.value?.respondInteraction(second!.id, false)

    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-md')?.textContent).toContain('已按审批结果处理')
    })

    expect(execA).toHaveBeenCalledTimes(1)
    expect(execB).not.toHaveBeenCalled()
    expect(chat.value?.pendingInteractions).toHaveLength(0)

    const assistant = messages.value[1] as ChatAssistantMessage
    const toolParts = assistant.parts.filter((p) => p.type === 'tool')
    expect(toolParts[0]?.toolCall.status).toBe('success')
    expect(toolParts[1]?.toolCall.status).toBe('rejected')
  })

  it('审批拒绝回灌模型收敛；交互挂起期间 abort 立即清空停靠区并收敛消息终态', async () => {
    const exec = vi.fn(() => 'never')
    const riskyTool = defineTool({
      name: 'dropTable',
      label: '删表',
      description: '删表',
      parameters: {},
      needsConfirm: true,
      execute: exec
    })

    let round = 0
    const transport: ChatTransport = (_req, handlers) => {
      round++
      if (round === 1) {
        handlers.onToolCall?.({ id: 'c-drop', name: 'dropTable', arguments: '{"table":"users"}' })
        return
      }
      handlers.onTextDelta('已取消删表操作。')
    }

    // 1. 拒绝审批后回灌模型
    const m1 = mountAiChat({ transport, tools: [riskyTool] })
    m1.chat.value?.send('删表')
    await vi.waitFor(() => {
      expect(m1.host.querySelector('.u-ai-chat__dock .u-ai-approval-banner__card')).toBeTruthy()
    })

    const rejectBtn = [
      ...m1.host.querySelectorAll<HTMLButtonElement>(
        '.u-ai-chat__dock .u-ai-approval-banner__actions button'
      )
    ].find((b) => b.textContent?.includes('拒绝'))!
    rejectBtn.click()

    await vi.waitFor(() => {
      expect(m1.host.querySelector('.u-ai-md')?.textContent).toContain('已取消删表操作。')
    })
    expect(exec).not.toHaveBeenCalled()
    expect(m1.host.querySelector('.u-ai-chat__dock')).toBeFalsy()
    m1.unmount()

    // 2. 提问挂起期间 abort 立即清空停靠区并收敛为 aborted
    const messages = ref<ChatMessage[]>([])
    const m2 = mountAiChat({
      messages,
      transport: (_req, handlers) => {
        handlers.onToolCall?.({
          id: 'c-ask-abort',
          name: 'askQuestion',
          arguments: JSON.stringify({
            questions: [{ question: '要继续吗？', options: ['是', '否'] }]
          })
        })
      }
    })
    m2.chat.value?.send('问个问题')
    await vi.waitFor(() => {
      expect(m2.host.querySelector('.u-ai-chat__dock .u-ai-question-card')).toBeTruthy()
    })

    m2.chat.value?.abort()
    await vi.waitFor(() => {
      expect(m2.host.querySelector('.u-ai-chat__dock')).toBeFalsy()
      expect(m2.chat.value?.pendingInteractions).toHaveLength(0)
      expect((messages.value[1] as ChatAssistantMessage)?.status).toBe('aborted')
    })
  })
})
