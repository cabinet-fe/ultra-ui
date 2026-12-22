// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick } from 'vue'

import { UAiReasoning } from '..'
import type { AiReasoningProps } from '../../../types'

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

function mountReasoning(props: AiReasoningProps, slots?: Record<string, () => any>) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render: () => h(UAiReasoning, props, slots) })
  app.mount(host)

  return {
    host,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('UAiReasoning', () => {
  it('默认折叠且头部为语义 button，点击展开与收起，支持 defaultExpanded 与默认插槽', async () => {
    const collapsed = mountReasoning({ content: '推理详情' })
    const headerBtn = collapsed.host.querySelector<HTMLButtonElement>('.u-ai-reasoning__header')!
    expect(headerBtn.tagName).toBe('BUTTON')
    expect(headerBtn.getAttribute('aria-expanded')).toBe('false')
    expect(collapsed.host.querySelector('.u-ai-reasoning__title')?.textContent).toBe('思考过程')
    expect(collapsed.host.querySelector('.u-ai-reasoning__content')).toBeFalsy()

    headerBtn.click()
    await nextTick()
    expect(headerBtn.getAttribute('aria-expanded')).toBe('true')
    expect(collapsed.host.querySelector('.u-ai-reasoning.is-expanded')).toBeTruthy()
    expect(collapsed.host.querySelector('.u-ai-reasoning__text')?.textContent).toBe('推理详情')

    headerBtn.click()
    await nextTick()
    expect(headerBtn.getAttribute('aria-expanded')).toBe('false')
    expect(collapsed.host.querySelector('.u-ai-reasoning__content')).toBeFalsy()
    collapsed.unmount()

    const expanded = mountReasoning(
      { content: '默认文本', defaultExpanded: true },
      { default: () => h('span', { class: 'custom-reasoning' }, '自定义思考渲染') }
    )
    expect(expanded.host.querySelector('.u-ai-reasoning.is-expanded')).toBeTruthy()
    expect(expanded.host.querySelector('.custom-reasoning')?.textContent).toBe('自定义思考渲染')
    expanded.unmount()
  })

  it('thinking 状态显示「思考中…」与折叠态最新一行，直接读取 durationMs（亚秒不报耗时）', async () => {
    const thinkingMount = mountReasoning({
      content: '第一行思考\n\n最后一行思考\n',
      thinking: true
    })
    expect(thinkingMount.host.querySelector('.u-ai-reasoning__title')?.textContent).toBe('思考中…')
    expect(
      thinkingMount.host.querySelector('.u-ai-reasoning__title')?.classList.contains('u-shine')
    ).toBe(true)
    expect(thinkingMount.host.querySelector('.u-ai-thinking-icon.is-active')).toBeTruthy()
    expect(thinkingMount.host.querySelector('.u-ai-reasoning__line')?.textContent).toBe(
      '最后一行思考'
    )

    // 展开后头部右侧最新一行隐藏
    thinkingMount.host.querySelector<HTMLButtonElement>('.u-ai-reasoning__header')!.click()
    await nextTick()
    expect(thinkingMount.host.querySelector('.u-ai-reasoning__line')).toBeFalsy()
    thinkingMount.unmount()

    const subSecond = mountReasoning({ content: '很快', durationMs: 600 })
    expect(subSecond.host.querySelector('.u-ai-reasoning__title')?.textContent).toBe('思考过程')
    subSecond.unmount()

    const longDuration = mountReasoning({ content: '很久', durationMs: 4200 })
    expect(longDuration.host.querySelector('.u-ai-reasoning__title')?.textContent).toBe('思考了 4s')
    longDuration.unmount()
  })
})
