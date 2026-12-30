// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h } from 'vue'

import UEmpty from '../empty.vue'

function mountEmpty(props: Record<string, unknown> = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const app = createApp({ render: () => h(UEmpty, props) })
  app.mount(host)

  return {
    root: () => host.querySelector<HTMLElement>('.u-empty'),
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('UEmpty', () => {
  it('默认渲染为 div.u-empty 并展示默认文案', () => {
    const ctx = mountEmpty()
    const root = ctx.root()!

    expect(root.tagName).toBe('DIV')
    expect(root.className).toBe('u-empty')
    expect(root.textContent?.trim()).toBe('暂无数据')

    ctx.unmount()
  })

  it('支持自定义 text 与 size', () => {
    const ctx = mountEmpty({ text: '列表为空', size: 64 })
    const root = ctx.root()!

    expect(root.textContent?.trim()).toBe('列表为空')
    expect(root.querySelector<HTMLElement>('.u-icon')?.style.fontSize).toBe('64px')

    ctx.unmount()
  })
})
