// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h } from 'vue'

import Progress from './progress.vue'

function classNames(bemPrefix: 'u-' | 'um-') {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render: () => h(Progress, { bemPrefix }) })
  app.mount(host)
  const names = [...(host.querySelector('[class]')?.classList ?? [])]
  app.unmount()
  host.remove()
  return names
}

describe('Progress', () => {
  it('两种前缀渲染对应块类名', () => {
    expect(classNames('u-')).toContain('u-progress')
    expect(classNames('um-')).toContain('um-progress')
  })
})
