// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { defineComponent, h, nextTick, ref, watch, type PropType } from 'vue'

import type { ChatSessionEvent } from '../../../chat/session'
import { defineToolMeta, type ChatMessage, type ChatToolCall } from '../../../chat/types'
import { createQuestionToolMeta } from '../../../index'
import type { ChatModelOption } from '../../../providers'
import { cleanupMountedChats, createMockSession, expandStepGroup, mountAiChat } from './_helpers'

afterEach(() => {
  cleanupMountedChats()
})

describe('UAiChat Session', () => {
  it('历史回放将多条事件在内存中 fold 后单次同步渲染', async () => {
    const history: ChatSessionEvent[] = [
      { type: 'user/message', messageId: 'u1', seq: 1, content: '历史提问' },
      {
        type: 'assistant/message',
        messageId: 'a1',
        seq: 2,
        parts: [
          { type: 'reasoning', id: 'r1', text: '先查历史记录', streaming: false, durationMs: 2000 },
          { type: 'text', id: 't1', text: '这是历史回复内容' }
        ],
        history: true
      },
      { type: 'user/message', messageId: 'u2', seq: 3, content: '第二轮历史' },
      { type: 'assistant/message', messageId: 'a2', seq: 4, content: '第二轮回复', history: true }
    ]

    const session = createMockSession(history)
    const messages = ref<ChatMessage[]>([])
    let syncCount = 0
    watch(messages, (list) => {
      if (list.length > 0) syncCount += 1
    })

    const { host } = mountAiChat({ transport: session.transport, messages })

    await vi.waitFor(() => {
      expect(host.querySelectorAll('[data-turn]')).toHaveLength(2)
    })

    // 4 条历史事件仅触发一次响应式同步
    expect(syncCount).toBe(1)
    expect(session.fetchHistorySpy).toHaveBeenCalledTimes(1)
    expect(host.textContent).toContain('历史提问')
    expect(host.textContent).toContain('这是历史回复内容')
    expect(host.textContent).toContain('第二轮回复')
  })

  it('流式 assistant/chunk 合批渲染并在 finish 时落定与触发回调', async () => {
    const session = createMockSession()
    const onFinish = vi.fn()
    const { host } = mountAiChat({ transport: session.transport, onFinish })

    session.emit({ type: 'user/message', messageId: 'u1', seq: 1, content: '讲讲原理' })
    session.emit({ type: 'running', running: true })
    session.emit({
      type: 'assistant/chunk',
      messageId: 'a1',
      delta: '',
      reasoningDelta: '思考中...'
    })
    session.emit({ type: 'assistant/chunk', messageId: 'a1', delta: '第一段' })
    session.emit({ type: 'assistant/chunk', messageId: 'a1', delta: '第二段' })
    session.emit({ type: 'finish' })

    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-md')?.textContent).toContain('第一段第二段')
      expect(onFinish).toHaveBeenCalledTimes(1)
    })
  })

  it('支持无正文工具调用渲染（不注入内置 askQuestion，支持 ChatToolMeta.render 与通用视图）', async () => {
    const CustomToolView = defineComponent({
      props: {
        toolCall: { type: Object as PropType<ChatToolCall>, required: true },
        result: { type: Object as PropType<{ rows?: number } | undefined>, default: undefined }
      },
      setup(props) {
        return () =>
          h(
            'div',
            { class: 'session-meta-render' },
            `meta:${props.toolCall.name}:${props.result?.rows}`
          )
      }
    })

    const customMeta = defineToolMeta<Record<string, unknown>, { rows: number }>({
      name: 'queryMetrics',
      label: '指标查询',
      render: CustomToolView
    })

    const session = createMockSession()
    const { host } = mountAiChat({ transport: session.transport, tools: [customMeta] })

    session.emit({ type: 'user/message', messageId: 'u1', seq: 1, content: '拉指标并检查' })
    session.emit({ type: 'running', running: true })
    session.emit({
      type: 'tool/call',
      callId: 'c-meta',
      name: 'queryMetrics',
      arguments: '{"table":"kpi"}',
      seq: 2
    })
    session.emit({
      type: 'tool/result',
      callId: 'c-meta',
      status: 'success',
      result: '{"rows":42}',
      seq: 3
    })
    // 无 meta 注册的同名 askQuestion 在 session 下不自动注入内置工具，走通用工具卡
    session.emit({
      type: 'tool/call',
      callId: 'c-plain',
      name: 'askQuestion',
      arguments: '{"note":"raw"}',
      seq: 4
    })
    session.emit({
      type: 'tool/result',
      callId: 'c-plain',
      status: 'success',
      result: 'raw-output',
      seq: 5
    })
    session.emit({ type: 'finish' })

    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-step-group__title')?.textContent).toBe('已完成 2 个步骤')
    })

    await expandStepGroup(host)
    // 自定义 meta.render 生效且默认保持展开
    expect(host.querySelector('.session-meta-render')?.textContent).toBe('meta:queryMetrics:42')
    // 未注册 meta 的工具走通用工具卡而非提问卡
    expect(host.querySelector('.u-ai-question-card')).toBeFalsy()
    const cards = host.querySelectorAll<HTMLElement>('.u-ai-tool-call')
    expect(cards).toHaveLength(2)
    cards[1]!.querySelector<HTMLElement>('.u-collapse__header')!.click()
    await nextTick()
    expect(cards[1]!.textContent).toContain('raw-output')
  })

  it('审批与提问统一停靠，并发审批不丢包，提问提交与取消均在流内原位保留摘要', async () => {
    const session = createMockSession()
    const { host, chat } = mountAiChat({
      transport: session.transport,
      tools: [createQuestionToolMeta()]
    })

    session.emit({ type: 'user/message', messageId: 'u1', seq: 1, content: '执行部署并确认' })
    session.emit({ type: 'running', running: true })
    session.emit({
      type: 'tool/call',
      callId: 'c-shell',
      name: 'run_bash',
      arguments: '{"command":"deploy.sh"}',
      seq: 2
    })
    // 同时推送关联 callId 的审批与无 callId 的全局审批
    session.emit({
      type: 'approval/requested',
      approvalId: 'ap-1',
      toolName: 'run_bash',
      callId: 'c-shell',
      rpcId: 'rpc-ap-1'
    })
    session.emit({
      type: 'approval/requested',
      approvalId: 'ap-2',
      toolName: 'cluster_lock',
      reason: '申请发布锁',
      rpcId: 'rpc-ap-2'
    })

    await vi.waitFor(() => {
      expect(host.querySelectorAll('.u-ai-chat__dock .u-ai-approval-banner__card')).toHaveLength(2)
    })

    // 流内工具卡不重复渲染确认按钮
    await expandStepGroup(host)
    expect(host.querySelector('.u-ai-tool-call__confirm')).toBeFalsy()

    // 连续并发响应两条不同 rpcId 的审批，createServerTransport 按 rpcId 独立去重不丢包
    chat.value?.respondInteraction('rpc-ap-1', true)
    chat.value?.respondInteraction('rpc-ap-2', false)
    expect(session.respondSpy).toHaveBeenCalledWith('rpc-ap-1', true, undefined)
    expect(session.respondSpy).toHaveBeenCalledWith('rpc-ap-2', false, undefined)

    session.emit({ type: 'approval/resolved', approvalId: 'ap-1', outcome: 'approved' })
    session.emit({ type: 'approval/resolved', approvalId: 'ap-2', outcome: 'rejected' })
    session.emit({
      type: 'tool/result',
      callId: 'c-shell',
      status: 'success',
      result: 'ok',
      seq: 3
    })

    // 关联 callId 的提问停靠在底部停靠区，流内不重复渲染交互表单
    session.emit({
      type: 'tool/call',
      callId: 'c-q1',
      name: 'askQuestion',
      arguments: JSON.stringify({
        questions: [{ question: '发布区域？', options: ['cn-east', 'us-west'] }]
      }),
      seq: 4
    })
    session.emit({
      type: 'question/requested',
      rpcId: 'rpc-q1',
      callId: 'c-q1',
      questions: [{ question: '发布区域？', options: ['cn-east', 'us-west'] }]
    })

    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-chat__dock .u-ai-question-card')).toBeTruthy()
    })
    expect(host.querySelector('.u-ai-message-list__reply-tool .u-ai-question-card')).toBeFalsy()

    // 选中并提交提问
    host.querySelectorAll<HTMLElement>('.u-ai-chat__dock .u-ai-question-card__opt')[1]!.click()
    await nextTick()
    const submitBtn = [
      ...host.querySelectorAll<HTMLButtonElement>(
        '.u-ai-chat__dock .u-ai-question-card__actions button'
      )
    ].find((b) => b.textContent?.includes('提交'))!
    submitBtn.click()

    expect(session.respondSpy).toHaveBeenCalledWith('rpc-q1', true, [
      { question: '发布区域？', answer: 'us-west' }
    ])

    session.emit({ type: 'question/resolved', questionRpcId: 'rpc-q1', outcome: 'answered' })
    session.emit({
      type: 'tool/result',
      callId: 'c-q1',
      status: 'success',
      result: JSON.stringify({ answers: [{ question: '发布区域？', answer: 'us-west' }] }),
      seq: 5
    })

    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-chat__dock')).toBeFalsy()
      const inlineCard = host.querySelector('.u-ai-message-list__reply-tool .u-ai-question-card')
      expect(inlineCard?.querySelector('.u-ai-question-card__result-a')?.textContent).toContain(
        'us-west'
      )
    })

    // 第二个提问被服务端取消：流内原位显示「已取消」
    session.emit({
      type: 'tool/call',
      callId: 'c-q2',
      name: 'askQuestion',
      arguments: JSON.stringify({
        questions: [{ question: '需要通知全员吗？', options: ['是', '否'] }]
      }),
      seq: 6
    })
    session.emit({
      type: 'question/requested',
      rpcId: 'rpc-q2',
      callId: 'c-q2',
      questions: [{ question: '需要通知全员吗？', options: ['是', '否'] }]
    })
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-chat__dock .u-ai-question-card')).toBeTruthy()
    })
    session.emit({ type: 'question/resolved', questionRpcId: 'rpc-q2', outcome: 'cancelled' })

    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-chat__dock')).toBeFalsy()
      const statuses = [
        ...host.querySelectorAll('.u-ai-message-list__reply-tool .u-ai-question-card__status')
      ].map((el) => el.textContent?.trim())
      expect(statuses).toContain('已取消')
    })
  })

  it('支持 jobs/snapshot 作业条、queue/snapshot 队列与 lastRequestUsage / tokenUsage 用量投影', async () => {
    const models: ChatModelOption[] = [
      { id: 'claude-4', label: 'Claude 4', providerId: 'anthropic', contextWindow: 10000 }
    ]
    const session = createMockSession()
    const { host } = mountAiChat({ transport: session.transport, models, tokenUsageDetail: true })

    // 初始无 jobs / 无 queue / 无 usage
    expect(host.querySelector('.u-ai-job-bar')).toBeFalsy()
    expect(host.querySelector('.u-ai-message-queue')).toBeFalsy()
    expect(host.querySelector('.u-ai-context-usage__trigger')).toBeFalsy()

    // 推送作业条快照
    session.emit({
      type: 'jobs/snapshot',
      jobs: [
        { id: 'j1', kind: 'bash', label: '构建前端产物', status: 'running' },
        { id: 'j2', kind: 'search', label: '检索依赖', status: 'done' }
      ]
    })
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-job-bar__head')?.textContent).toContain('作业 · 2')
    })
    const jobItems = host.querySelectorAll('.u-ai-job-bar__item')
    expect(jobItems).toHaveLength(2)
    expect(jobItems[0]?.querySelector('.u-ai-job-bar__label')?.classList.contains('u-shine')).toBe(
      true
    )
    expect(jobItems[0]?.querySelector('.u-ai-job-bar__dot')?.classList.contains('is-running')).toBe(
      true
    )

    // 推送队列快照
    session.emit({ type: 'queue/snapshot', items: [{ id: 'q1', content: '服务端排队任务' }] })
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-message-queue__text')?.textContent).toBe('服务端排队任务')
    })

    // 推送 tokenUsage（累计）与 lastRequestUsage（当前上下文占用）
    session.emit({
      type: 'projection',
      key: 'tokenUsage',
      seq: 10,
      value: { promptTokens: 3000, completionTokens: 500, totalTokens: 3500, cacheHitTokens: 1200 }
    })
    session.emit({
      type: 'projection',
      key: 'tokenUsage',
      seq: 11,
      value: { promptTokens: 4500, completionTokens: 500, totalTokens: 5000 }
    })
    session.emit({
      type: 'projection',
      key: 'lastRequestUsage',
      seq: 12,
      value: { promptTokens: 8000, completionTokens: 500, totalTokens: 8500 }
    })

    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-context-usage__trigger')).toBeTruthy()
    })
    // lastRequestUsage 8500 / 10000 = 85% -> warning 级别
    const ring = host.querySelector('.u-ai-context-usage__ring-value')!
    expect(ring.getAttribute('stroke-dasharray')).toBe('85 100')
    expect(ring.classList.contains('is-warning')).toBe(true)

    host.querySelector<HTMLElement>('.u-ai-context-usage__trigger')!.click()
    await nextTick()
    await nextTick()

    const panel = document.body.querySelector('.u-ai-context-usage__panel')!
    expect(panel.querySelector('.u-ai-context-usage__header')?.textContent?.trim()).toBe(
      '上下文窗口'
    )
    expect(panel.querySelector('.u-ai-context-usage__percent')?.textContent?.trim()).toBe(
      '85% 已使用'
    )
    expect(panel.querySelector('.u-ai-context-usage__window-text')?.textContent?.trim()).toBe(
      '8.5K / 10K tokens'
    )

    const rows: Record<string, string> = {}
    panel.querySelectorAll('.u-ai-context-usage__row').forEach((row) => {
      const label = row.querySelector('.u-ai-context-usage__label')?.textContent?.trim() ?? ''
      rows[label] = row.querySelector('.u-ai-context-usage__value')?.textContent?.trim() ?? ''
    })
    expect(rows['总计']).toBe('8.5K')
    expect(rows['输入']).toBe('7.5K')
    expect(rows['输出']).toBe('1K')
    expect(rows['可用']).toBe('1.5K')
    expect(rows['缓存命中率']).toBe('16%')
    expect(rows['缓存命中']).toBe('1.2K')
  })

  it('error 事件上抛并展示错误状态；readonly 隐藏输入区并禁用交互动作', async () => {
    const onError = vi.fn()
    const session = createMockSession()
    const { host, chat } = mountAiChat({
      transport: session.transport,
      welcome: '点我提问',
      readonly: true,
      onError
    })

    // readonly 态无输入区，点击欢迎语不触发 session.send
    expect(host.querySelector('.u-ai-composer')).toBeFalsy()
    const welcomeBtn = host.querySelector<HTMLButtonElement>('.u-ai-message-list__welcome-item')!
    expect(welcomeBtn.disabled).toBe(true)
    welcomeBtn.click()
    expect(session.sendSpy).not.toHaveBeenCalled()

    // 队列在 readonly 态不渲染操作按钮
    session.emit({ type: 'queue/snapshot', items: [{ id: 'q1', content: '只读队列项' }] })
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-message-queue__item')).toBeTruthy()
    })
    expect(host.querySelector('.u-ai-message-queue__actions')).toBeFalsy()

    // error 事件上抛触发 error emit、同步 chat.error 并在气泡展示告警
    session.emit({ type: 'user/message', messageId: 'u1', seq: 1, content: '执行' })
    session.emit({ type: 'assistant/chunk', messageId: 'a1', delta: '处理中' })
    session.emit({ type: 'error', code: 'UPSTREAM_503', message: '服务端上游异常' })

    await vi.waitFor(() => {
      expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: '服务端上游异常' }))
      expect(chat.value?.error?.message).toBe('服务端上游异常')
      expect(host.querySelector('[role="alert"]')?.textContent).toContain('服务端上游异常')
    })
  })
})
