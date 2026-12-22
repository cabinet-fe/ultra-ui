// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { computed, createApp, h, nextTick, provide, ref } from 'vue'

import { AskQuestionRender, UAiQuestionCard } from '..'
import type { ChatInteraction, ChatInteractionResolution, ChatToolCall } from '../../../chat/types'
import type { AskQuestionItem } from '../../../tools'
import type { AiQuestionCardProps } from '../../../types'
import { AiChatDIKey, type AiChatContext } from '../../_shared/di'

let warnSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  const injectionWarnings = warnSpy.mock.calls.filter((args) =>
    args.some(
      (arg) => typeof arg === 'string' && (arg.includes('injection') || arg.includes('AiChatDIKey'))
    )
  )
  expect(injectionWarnings).toEqual([])
  warnSpy.mockRestore()
})

function mountCard(props: AiQuestionCardProps & Record<string, unknown>) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render: () => h(UAiQuestionCard, props) })
  app.mount(host)
  return {
    host,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

const actionBtn = (host: HTMLElement, text: string) =>
  [...host.querySelectorAll<HTMLElement>('.u-ai-question-card__actions button')].find((b) =>
    b.textContent?.includes(text)
  )

const optionBtn = (host: HTMLElement, text: string) =>
  [...host.querySelectorAll<HTMLElement>('.u-ai-question-card__opt')].find((el) =>
    el.textContent?.includes(text)
  )

describe('UAiQuestionCard', () => {
  it('脱离 UAiChat 独立挂载支持单选、进度点 button/aria-current、翻页与 submit(answers)', async () => {
    const onSubmit = vi.fn()
    const { host, unmount } = mountCard({
      questions: [
        { question: '语言？', options: ['TypeScript', 'JavaScript'] },
        { question: '框架？', options: ['Vue 3 (推荐)', 'React'] },
        { question: '补充？', placeholder: '选填' }
      ],
      onSubmit
    })

    expect(host.querySelector('.u-ai-question-card__count')?.textContent).toBe('1 / 3')
    const dots = host.querySelectorAll<HTMLButtonElement>('button.u-ai-question-card__dot')
    expect(dots).toHaveLength(3)
    expect(dots[0]?.getAttribute('aria-current')).toBe('step')
    expect(dots[1]?.getAttribute('aria-current')).toBeNull()
    expect(actionBtn(host, '上一个')?.className).toContain('is-disabled')

    // 单选选中后自动前进到第 2 题
    optionBtn(host, 'TypeScript')!.click()
    await nextTick()
    expect(host.querySelector('.u-ai-question-card__q')?.textContent).toContain('框架？')
    expect(dots[1]?.getAttribute('aria-current')).toBe('step')
    expect(host.querySelector('.u-ai-question-card__badge')?.textContent?.trim()).toBe('推荐')

    // 返回第 1 题检查选中态保持
    actionBtn(host, '上一个')!.click()
    await nextTick()
    expect(optionBtn(host, 'TypeScript')?.className).toContain('is-selected')

    // 前进到第 2 题选 React 自动到第 3 题，未全部作答前「提交」不可用
    actionBtn(host, '下一个')!.click()
    await nextTick()
    optionBtn(host, 'React')!.click()
    await nextTick()
    expect(host.querySelector('.u-ai-question-card__q')?.textContent).toContain('补充？')
    expect(actionBtn(host, '提交')?.className).toContain('is-disabled')

    const input = host.querySelector<HTMLInputElement>('.u-ai-question-card__input')!
    input.value = '无补充'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()

    actionBtn(host, '提交')!.click()
    await nextTick()
    expect(onSubmit).toHaveBeenCalledWith([
      { question: '语言？', answer: 'TypeScript' },
      { question: '框架？', answer: 'React' },
      { question: '补充？', answer: '无补充' }
    ])
    unmount()
  })

  it('父级重算数组引用不清空用户草稿；同展示文案选项按稳定下标选择；单选空格输入不清空已选项', async () => {
    const questions = ref<AskQuestionItem[]>([
      {
        question: '选择方案',
        options: [
          { label: '默认 (推荐)', description: '方案一' },
          { label: '默认', description: '方案二' }
        ]
      }
    ])
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp({ render: () => h(UAiQuestionCard, { questions: questions.value }) })
    app.mount(host)

    const opts = host.querySelectorAll<HTMLElement>('.u-ai-question-card__opt')
    opts[0]!.click()
    await nextTick()
    // 仅第一项被选中，同展示文案的第二项不串选
    expect(opts[0]?.classList.contains('is-selected')).toBe(true)
    expect(opts[1]?.classList.contains('is-selected')).toBe(false)

    // 单选自定义输入仅空格时，不清空已选预设选项
    const input = host.querySelector<HTMLInputElement>('.u-ai-question-card__input')!
    input.value = '   '
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
    expect(opts[0]?.classList.contains('is-selected')).toBe(true)

    // 父级生成新数组引用（内容相同）不重置草稿
    questions.value = [
      {
        question: '选择方案',
        options: [
          { label: '默认 (推荐)', description: '方案一' },
          { label: '默认', description: '方案二' }
        ]
      }
    ]
    await nextTick()
    expect(
      host
        .querySelectorAll<HTMLElement>('.u-ai-question-card__opt')[0]
        ?.classList.contains('is-selected')
    ).toBe(true)

    app.unmount()
    host.remove()
  })

  it('仅对前 9 项显示 1-9 快捷键编号，第 10 项及超过 9 项时的自定义输入不显示 10', () => {
    const tenOptions = Array.from({ length: 10 }, (_, i) => `选项 ${i + 1}`)
    const { host, unmount } = mountCard({
      questions: [{ question: '多选项', options: tenOptions }]
    })

    const optNums = [
      ...host.querySelectorAll('.u-ai-question-card__opt .u-ai-question-card__num')
    ].map((el) => el.textContent?.trim())
    expect(optNums).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9'])
    // 自定义输入行不显示 10/11
    expect(host.querySelector('.u-ai-question-card__custom .u-ai-question-card__num')).toBeFalsy()
    unmount()
  })

  it('跳过：不回答全部问题，直接提交', async () => {
    const onSubmit = vi.fn()
    const { host, unmount } = mountCard({
      questions: [
        { question: '语言？', options: ['TypeScript', 'JavaScript'] },
        { question: '框架？', options: ['Vue 3', 'React'] },
        { question: '补充？' }
      ],
      onSubmit
    })

    // 第 1 题已作答，翻到第 2 题点「跳过」：已答内容不保留，整组提交
    optionBtn(host, 'TypeScript')!.click()
    await nextTick()
    actionBtn(host, '跳过')!.click()
    await nextTick()

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith([
      { question: '语言？', answer: '', skipped: true },
      { question: '框架？', answer: '', skipped: true },
      { question: '补充？', answer: '', skipped: true }
    ])
    unmount()
  })

  it('支持多选（预设与自定义共存）与自定义输入 IME 保护', async () => {
    const onSubmit = vi.fn()
    const { host, unmount } = mountCard({
      questions: [
        {
          header: '能力',
          question: '选能力',
          multiple: true,
          options: [{ label: 'SSR', description: '服务端渲染' }, { label: 'PWA' }]
        },
        { question: '备注？' }
      ],
      onSubmit
    })

    expect(host.querySelector('.u-ai-question-card__tag')?.textContent?.trim()).toBe('能力')
    expect(host.querySelector('.u-ai-question-card__mode')?.textContent?.trim()).toBe('多选')
    expect(host.querySelector('.u-ai-question-card__opt-desc')?.textContent).toContain('服务端渲染')

    optionBtn(host, 'SSR')!.click()
    optionBtn(host, 'PWA')!.click()
    const input1 = host.querySelector<HTMLInputElement>('.u-ai-question-card__input')!
    input1.value = 'i18n'
    input1.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()

    // 多选选中后停留在当前题，且 IME Enter 不前进
    expect(host.querySelector('.u-ai-question-card__q')?.textContent).toContain('选能力')
    input1.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true })
    )
    await nextTick()
    expect(host.querySelector('.u-ai-question-card__q')?.textContent).toContain('选能力')

    // 正常 Enter 前进到第 2 题
    input1.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await nextTick()
    expect(host.querySelector('.u-ai-question-card__q')?.textContent).toContain('备注？')

    const input2 = host.querySelector<HTMLInputElement>('.u-ai-question-card__input')!
    input2.value = '尽快'
    input2.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()

    // compositionstart 期间回车不误提交
    input2.dispatchEvent(new Event('compositionstart', { bubbles: true }))
    input2.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await nextTick()
    expect(onSubmit).not.toHaveBeenCalled()
    input2.dispatchEvent(new Event('compositionend', { bubbles: true }))

    input2.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await nextTick()
    expect(onSubmit).toHaveBeenCalledWith([
      { question: '选能力', answer: 'SSR、PWA、i18n', answers: ['SSR', 'PWA', 'i18n'] },
      { question: '备注？', answer: '尽快' }
    ])
    unmount()
  })

  it('卡片快捷键 1-9 / Enter / 方向键工作正常', async () => {
    const onSubmit = vi.fn()
    const { host, unmount } = mountCard({
      questions: [
        { question: 'Q1', options: ['A', 'B'] },
        { question: 'Q2', options: ['C', 'D'] }
      ],
      onSubmit
    })

    const card = host.querySelector<HTMLElement>('.u-ai-question-card')!
    card.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await nextTick()
    expect(host.querySelector('.u-ai-question-card__q')?.textContent).toContain('Q2')

    card.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    await nextTick()
    expect(host.querySelector('.u-ai-question-card__q')?.textContent).toContain('Q1')

    // 按 2 选 B（单选自动跳 Q2）
    card.dispatchEvent(new KeyboardEvent('keydown', { key: '2', bubbles: true }))
    await nextTick()
    expect(host.querySelector('.u-ai-question-card__q')?.textContent).toContain('Q2')

    // 按 1 选 C，再按 Enter 提交
    card.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }))
    await nextTick()
    card.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await nextTick()

    expect(onSubmit).toHaveBeenCalledWith([
      { question: 'Q1', answer: 'B' },
      { question: 'Q2', answer: 'C' }
    ])
    unmount()
  })

  it('支持已答摘要态与 error 状态展示', () => {
    const answered = mountCard({
      questions: [],
      answers: [
        { question: '问题 1', answer: '答案 1' },
        { question: '问题 2', answer: '', skipped: true },
        { question: '问题 3', answer: '' }
      ]
    })
    expect(answered.host.querySelector('.u-ai-question-card__head')?.textContent).toContain(
      '已回答 3 个问题'
    )
    const results = answered.host.querySelectorAll('.u-ai-question-card__result-a')
    expect(results[0]?.textContent?.trim()).toBe('答案 1')
    expect(results[1]?.textContent?.trim()).toBe('已跳过')
    expect(results[2]?.textContent?.trim()).toBe('未作答')
    answered.unmount()

    const errored = mountCard({ questions: [{ question: 'Q' }], error: '已取消' })
    expect(errored.host.querySelector('.u-ai-question-card__status')?.textContent).toBe('已取消')
    expect(errored.host.querySelector('.u-ai-question-card__actions')).toBeFalsy()
    errored.unmount()
  })
})

describe('AskQuestionRender', () => {
  const sampleToolCall: ChatToolCall = {
    id: 'call-q1',
    name: 'askQuestion',
    arguments: JSON.stringify({
      questions: [{ question: '用什么数据库？', options: ['PostgreSQL', 'SQLite'] }]
    }),
    status: 'running'
  }

  function mountRender(di: AiChatContext, toolCall: ChatToolCall = sampleToolCall) {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp({
      setup() {
        provide(AiChatDIKey, di)
        return () => h(AskQuestionRender, { toolCall })
      }
    })
    app.mount(host)
    return {
      host,
      unmount() {
        app.unmount()
        host.remove()
      }
    }
  }

  it('独立挂载（非 docked）渲染作答表单并通过 respondInteraction 提交答案', async () => {
    const respondInteraction = vi.fn()
    const pendingInteractions = ref<ChatInteraction[]>([
      {
        id: 'int-1',
        kind: 'question',
        callId: 'call-q1',
        payload: {
          callId: 'call-q1',
          questions: [{ question: '用什么数据库？', options: ['PostgreSQL', 'SQLite'] }]
        }
      }
    ])

    const { host, unmount } = mountRender({
      pendingInteractions,
      respondInteraction,
      dockInteractions: false
    })

    expect(host.querySelector('.u-ai-question-card__q')?.textContent).toContain('用什么数据库？')
    optionBtn(host, 'PostgreSQL')!.click()
    await nextTick()
    actionBtn(host, '提交')!.click()
    await nextTick()

    expect(respondInteraction).toHaveBeenCalledWith('int-1', true, [
      { question: '用什么数据库？', answer: 'PostgreSQL' }
    ])
    unmount()
  })

  it('已被底部停靠区承接且未落定时不重复渲染；落定后原位展示问答摘要', async () => {
    const resolvedInteractions = ref<Record<string, ChatInteractionResolution>>({})
    const dockedIds = ref(new Set(['call-q1']))

    const { host, unmount } = mountRender({
      dockInteractions: true,
      dockedInteractionCallIds: computed(() => dockedIds.value),
      resolvedInteractions,
      pendingInteractions: ref<ChatInteraction[]>([
        {
          id: 'int-1',
          kind: 'question',
          callId: 'call-q1',
          payload: {
            callId: 'call-q1',
            questions: [{ question: '用什么数据库？', options: ['PostgreSQL', 'SQLite'] }]
          }
        }
      ])
    })

    // 未落定且在 docked 集合中 -> 流内不渲染
    expect(host.querySelector('.u-ai-question-card')).toBeFalsy()

    // 提交落定后通过 resolvedInteractions 原位渲染摘要
    resolvedInteractions.value = {
      'call-q1': { ok: true, value: [{ question: '用什么数据库？', answer: 'PostgreSQL' }] }
    }
    await nextTick()
    expect(host.querySelector('.u-ai-question-card__head')?.textContent).toContain('已回答')
    expect(host.querySelector('.u-ai-question-card__result-a')?.textContent?.trim()).toBe(
      'PostgreSQL'
    )
    unmount()
  })
})
