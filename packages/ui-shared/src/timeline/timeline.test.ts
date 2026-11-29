// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, type Component } from 'vue'

import TimelineItem from './timeline-item.vue'
import Timeline from './timeline.vue'

function classNames(component: Component, bemPrefix: 'u-' | 'um-') {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render: () => h(component, { bemPrefix }) })
  app.mount(host)
  const names = [...(host.querySelector('[class]')?.classList ?? [])]
  app.unmount()
  host.remove()
  return names
}

describe('Timeline', () => {
  it('两种前缀渲染对应块类名', () => {
    expect(classNames(Timeline, 'u-')).toContain('u-timeline')
    expect(classNames(Timeline, 'um-')).toContain('um-timeline')
  })
})

describe('TimelineItem', () => {
  it('两种前缀渲染对应块元素类名', () => {
    expect(classNames(TimelineItem, 'u-')).toContain('u-timeline__item')
    expect(classNames(TimelineItem, 'um-')).toContain('um-timeline__item')
  })
})
