// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h } from 'vue'

import Switch from './switch.vue'

function mount(bemPrefix: 'u-' | 'um-') {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render: () => h(Switch, { bemPrefix }) })
  app.mount(host)
  return {
    host,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('共享 Switch', () => {
  it('前缀 u- 渲染 u-switch', () => {
    const { host, unmount } = mount('u-')
    expect(host.querySelector('.u-switch')).toBeTruthy()
    unmount()
  })

  it('前缀 um- 渲染 um-switch', () => {
    const { host, unmount } = mount('um-')
    expect(host.querySelector('.um-switch')).toBeTruthy()
    unmount()
  })
})
