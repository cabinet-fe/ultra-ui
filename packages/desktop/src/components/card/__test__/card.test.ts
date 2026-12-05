// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h } from 'vue'

import UCardAction from '../card-action.vue'
import UCard from '../card.vue'

function mountCard(props: Record<string, unknown> = {}, children?: () => unknown) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const app = createApp({ render: () => h(UCard, props, { default: children ?? (() => '内容') }) })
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

describe('UCardAction', () => {
  it('alignRight 输出 is-align-right，默认不带', () => {
    const right = mountCard({}, () =>
      h(UCardAction, { alignRight: true }, { default: () => '操作' })
    )
    expect(
      right.root().querySelector('.u-card__action')!.classList.contains('is-align-right')
    ).toBe(true)
    right.unmount()

    const left = mountCard({}, () => h(UCardAction, null, { default: () => '操作' }))
    expect(left.root().querySelector('.u-card__action')!.classList.contains('is-align-right')).toBe(
      false
    )
    left.unmount()
  })
})
