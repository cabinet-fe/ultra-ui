// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick } from 'vue'

import { ReadonlyTags } from '..'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function mountReadonlyTags(labels: string[], limit?: number) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const app = createApp({
    render() {
      return h('div', { class: 'host' }, [h(ReadonlyTags, { labels, limit })])
    }
  })

  app.mount(host)

  return {
    host,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

function tagLabels(container: ParentNode) {
  return [...container.querySelectorAll('.u-tag')].map((el) => el.textContent?.trim())
}

describe('UReadonlyTags', () => {
  it('只渲染 limit 个标签，其余折叠为 +N 并在悬停时展示全部', async () => {
    const { host, unmount } = mountReadonlyTags(['甲', '乙', '丙', '丁'], 2)

    try {
      expect(tagLabels(host)).toEqual(['甲', '乙', '+2'])

      host.querySelector('.u-readonly-tags__more')!.dispatchEvent(new MouseEvent('mouseenter'))
      await nextTick()
      await sleep(200)

      const content = document.querySelector('.u-readonly-tags__content')!
      expect(tagLabels(content)).toEqual(['甲', '乙', '丙', '丁'])
    } finally {
      unmount()
    }
  })

  it('未设置 limit 时展示全部标签且不显示计数', () => {
    const { host, unmount } = mountReadonlyTags(['甲', '乙'])

    try {
      expect(tagLabels(host)).toEqual(['甲', '乙'])
      expect(host.querySelector('.u-readonly-tags__more')).toBeNull()
    } finally {
      unmount()
    }
  })
})
