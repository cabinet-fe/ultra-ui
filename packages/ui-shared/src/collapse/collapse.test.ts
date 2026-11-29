// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h } from 'vue'

import Collapse from './collapse.vue'

function mount(bemPrefix: 'u-' | 'um-') {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render: () => h(Collapse, { bemPrefix }) })
  app.mount(host)
  return {
    host,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('共享 Collapse', () => {
  it('前缀 u- 渲染 u-collapse', () => {
    const { host, unmount } = mount('u-')
    expect(host.querySelector('.u-collapse')).toBeTruthy()
    unmount()
  })

  it('前缀 um- 渲染 um-collapse', () => {
    const { host, unmount } = mount('um-')
    expect(host.querySelector('.um-collapse')).toBeTruthy()
    unmount()
  })
})
