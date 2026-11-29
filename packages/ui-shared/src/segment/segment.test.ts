// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h } from 'vue'

import Segment from './segment.vue'

function mount(bemPrefix: 'u-' | 'um-') {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render: () => h(Segment, { bemPrefix }) })
  app.mount(host)
  return {
    host,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('共享 Segment', () => {
  it('前缀 u- 渲染 u-segment', () => {
    const { host, unmount } = mount('u-')
    expect(host.querySelector('.u-segment')).toBeTruthy()
    unmount()
  })

  it('前缀 um- 渲染 um-segment', () => {
    const { host, unmount } = mount('um-')
    expect(host.querySelector('.um-segment')).toBeTruthy()
    unmount()
  })
})
