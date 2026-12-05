// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h } from 'vue'

import UCard from '../card.vue'

function mountCard(props: Record<string, unknown> = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const app = createApp({ render: () => h(UCard, props, { default: () => '内容' }) })
  app.mount(host)

  return {
    root: () => host.querySelector<HTMLElement>('.u-card')!,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('UCard hoverBeam', () => {
  it('默认不启用流光类', () => {
    const ctx = mountCard()
    expect(ctx.root().classList.contains('is-hover-beam')).toBe(false)
    ctx.unmount()
  })

  it('hoverBeam 输出 is-hover-beam，且可与 integrate 共存', () => {
    const ctx = mountCard({ hoverBeam: true, integrate: true })
    const root = ctx.root()
    expect(root.classList.contains('is-hover-beam')).toBe(true)
    expect(root.classList.contains('is-integrate')).toBe(true)
    ctx.unmount()
  })
})
