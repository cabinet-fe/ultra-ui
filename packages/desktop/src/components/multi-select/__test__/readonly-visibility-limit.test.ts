// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick } from 'vue'

import UMultiSelect from '../multi-select.vue'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const options = [
  { label: '语文', value: 'chinese' },
  { label: '数学', value: 'math' },
  { label: '英语', value: 'english' },
  { label: '物理', value: 'physics' }
]

function mountReadonly(props: Record<string, unknown> = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const app = createApp({
    render() {
      return h(UMultiSelect, {
        options,
        modelValue: ['chinese', 'math', 'english', 'physics'],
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

describe('UMultiSelect 只读态标签折叠', () => {
  it('默认展示全部只读标签', () => {
    const { host, unmount } = mountReadonly()

    try {
      expect(visibleLabels(host)).toEqual(['语文', '数学', '英语', '物理'])
      expect(host.querySelector('.u-readonly-tags__more')).toBeNull()
    } finally {
      unmount()
    }
  })

  it('配置 readonlyVisibilityLimit 后折叠为 +N，悬停查看全部', async () => {
    const { host, unmount } = mountReadonly({ readonlyVisibilityLimit: 2 })

    try {
      expect(visibleLabels(host)).toEqual(['语文', '数学', '+2'])

      host.querySelector('.u-readonly-tags__more')!.dispatchEvent(new MouseEvent('mouseenter'))
      await nextTick()
      await sleep(200)

      const content = document.querySelector('.u-readonly-tags__content')!
      expect([...content.querySelectorAll('.u-tag')].map((el) => el.textContent?.trim())).toEqual([
        '语文',
        '数学',
        '英语',
        '物理'
      ])
    } finally {
      unmount()
    }
  })
})
