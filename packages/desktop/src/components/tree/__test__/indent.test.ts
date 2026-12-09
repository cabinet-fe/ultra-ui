// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick } from 'vue'

import UTree from '../tree.vue'

const data = [
  {
    label: '亚洲',
    value: 'asia',
    children: [{ label: '中国', value: 'cn', children: [{ label: '北京', value: 'bj' }] }]
  },
  { label: '欧洲', value: 'eu' }
]

describe('UTree indent', () => {
  it('carries each node depth as an inline custom property instead of placeholder elements', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp({ render: () => h(UTree, { data, expandAll: true }) })
    app.mount(host)

    try {
      await nextTick()
      const nodes = [...document.body.querySelectorAll<HTMLElement>('.u-tree__node')]
      expect(
        nodes.map((el) => [
          el.querySelector('.u-tree__node-content')?.textContent?.trim(),
          el.style.getPropertyValue('--u-tree-depth')
        ])
      ).toEqual([
        ['亚洲', '0'],
        ['中国', '1'],
        ['北京', '2'],
        ['欧洲', '0']
      ])
      expect(document.body.querySelector('.u-tree__indent')).toBeNull()
    } finally {
      app.unmount()
      host.remove()
    }
  })
})
