// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick } from 'vue'

import UMultiTreeSelect from '../multi-tree-select.vue'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const data = [
  { label: '中国', value: 'cn' },
  { label: '日本', value: 'jp' },
  { label: '英国', value: 'uk' },
  { label: '法国', value: 'fr' }
]

function mountReadonly(props: Record<string, unknown> = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const app = createApp({
    render() {
      return h(UMultiTreeSelect, {
        data,
        modelValue: ['cn', 'jp', 'uk', 'fr'],
        readonly: true,
        ...props
      })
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

function visibleLabels(host: HTMLElement) {
  return [...host.querySelectorAll('.u-tag')].map((el) => el.textContent?.trim())
}

describe('UMultiTreeSelect 只读态标签折叠', () => {
  it('配置 readonlyVisibilityLimit 后折叠为 +N，悬停查看全部', async () => {
    const { host, unmount } = mountReadonly({ readonlyVisibilityLimit: 2 })

    try {
      expect(visibleLabels(host)).toEqual(['中国', '日本', '+2'])

      host.querySelector('.u-readonly-tags__more')!.dispatchEvent(new MouseEvent('mouseenter'))
      await nextTick()
      await sleep(200)

      const content = document.querySelector('.u-readonly-tags__content')!
      expect([...content.querySelectorAll('.u-tag')].map((el) => el.textContent?.trim())).toEqual([
        '中国',
        '日本',
        '英国',
        '法国'
      ])
    } finally {
      unmount()
    }
  })
})
