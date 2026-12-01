// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, defineComponent, h, nextTick, ref } from 'vue'

import { UTip } from '..'

function mountTip(props: Record<string, unknown>) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const app = createApp(
    defineComponent({
      setup() {
        return () =>
          h(
            UTip,
            // 本用例只校验尺寸类名；关掉箭头即跳过 floating-ui 的异步箭头定位
            { content: '提示', visible: true, hideArrow: true, ...props },
            () => h('button', { class: 'trigger' }, '触发')
          )
      }
    })
  )
  app.mount(host)
  return { app, host }
}

/** #pop-container 里的提示气泡元素（UTip 把内容 teleport 出去） */
function bubble(): HTMLElement {
  const container = document.getElementById('pop-container')
  const el = container?.querySelector('.u-tip__content')
  if (!(el instanceof HTMLElement)) throw new Error('未渲染出提示气泡')
  return el
}

describe('UTip 尺寸档', () => {
  it('size 写进弹出层的类名（字号与内边距由 .u-tip--<size> 提供）', async () => {
    const cases = [
      ['small', 'u-tip--small'],
      ['default', 'u-tip--default'],
      ['large', 'u-tip--large']
    ] as const

    for (const [size, className] of cases) {
      const { app } = mountTip({ size })
      await nextTick()
      // 弹出层脱离 .u-form-item 等祖先，尺寸只能靠自身类名承载
      expect(bubble().classList.contains(className)).toBe(true)
      app.unmount()
    }
  })

  it('不传 size 时回落到全局配置档', async () => {
    const { app } = mountTip({})
    await nextTick()

    const classes = [...bubble().classList]
    expect(classes.some((name) => /^u-tip--(small|default|large)$/.test(name))).toBe(true)
    app.unmount()
  })
})
