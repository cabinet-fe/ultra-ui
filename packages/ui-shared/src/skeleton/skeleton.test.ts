// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h } from 'vue'

import Skeleton from './skeleton.vue'

function mount(bemPrefix: 'u-' | 'um-') {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render: () => h(Skeleton, { bemPrefix }) })
  app.mount(host)
  return {
    host,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('共享 Skeleton', () => {
  it('前缀 u- 渲染 u-skeleton', () => {
    const { host, unmount } = mount('u-')
    expect(host.querySelector('.u-skeleton')).toBeTruthy()
    unmount()
  })

  it('前缀 um- 渲染 um-skeleton', () => {
    const { host, unmount } = mount('um-')
    expect(host.querySelector('.um-skeleton')).toBeTruthy()
    unmount()
  })
})
