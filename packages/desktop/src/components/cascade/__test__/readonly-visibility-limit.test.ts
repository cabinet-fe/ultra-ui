// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick } from 'vue'

import UCascade from '../cascade.vue'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const data = [
  { label: '浙江', value: 'zj' },
  { label: '江苏', value: 'js' },
  { label: '广东', value: 'gd' },
  { label: '四川', value: 'sc' }
]

function mountReadonly(props: Record<string, unknown> = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const app = createApp({
    render() {
      return h(UCascade, {
        data,
        multiple: true,
        modelValue: ['zj', 'js', 'gd', 'sc'],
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

describe('UCascade 多选只读态标签折叠', () => {
  it('配置 readonlyVisibilityLimit 后折叠为 +N，悬停查看全部', async () => {
    const { host, unmount } = mountReadonly({ readonlyVisibilityLimit: 2 })

    try {
      expect(visibleLabels(host)).toEqual(['浙江', '江苏', '+2'])

      host.querySelector('.u-readonly-tags__more')!.dispatchEvent(new MouseEvent('mouseenter'))
      await nextTick()
      await sleep(200)

      const content = document.querySelector('.u-readonly-tags__content')!
      expect([...content.querySelectorAll('.u-tag')].map((el) => el.textContent?.trim())).toEqual([
        '浙江',
        '江苏',
        '广东',
        '四川'
      ])
    } finally {
      unmount()
    }
  })
})
