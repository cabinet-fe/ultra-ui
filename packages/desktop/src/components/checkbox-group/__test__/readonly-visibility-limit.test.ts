// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick } from 'vue'

import UCheckboxGroup from '../checkbox-group.vue'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const items = [
  { label: '苹果', value: 'apple' },
  { label: '香蕉', value: 'banana' },
  { label: '橙子', value: 'orange' },
  { label: '葡萄', value: 'grape' }
]

function mountReadonly(props: Record<string, unknown> = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const app = createApp({
    render() {
      return h(UCheckboxGroup, {
        items,
        modelValue: ['apple', 'banana', 'orange', 'grape'],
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

describe('UCheckboxGroup 只读态标签折叠', () => {
  it('配置 readonlyVisibilityLimit 后折叠为 +N，悬停查看全部', async () => {
    const { host, unmount } = mountReadonly({ readonlyVisibilityLimit: 2 })

    try {
      expect(visibleLabels(host)).toEqual(['苹果', '香蕉', '+2'])

      host.querySelector('.u-readonly-tags__more')!.dispatchEvent(new MouseEvent('mouseenter'))
      await nextTick()
      await sleep(200)

      const content = document.querySelector('.u-readonly-tags__content')!
      expect([...content.querySelectorAll('.u-tag')].map((el) => el.textContent?.trim())).toEqual([
        '苹果',
        '香蕉',
        '橙子',
        '葡萄'
      ])
    } finally {
      unmount()
    }
  })
})
