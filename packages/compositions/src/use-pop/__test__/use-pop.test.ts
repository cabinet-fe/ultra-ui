// @vitest-environment happy-dom

import type { ComputePositionReturn, Placement } from '@floating-ui/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, defineComponent, h, shallowRef, type App } from 'vue'

import { usePop } from '../index'

const { computePositionMock } = vi.hoisted(() => ({ computePositionMock: vi.fn() }))

vi.mock('@floating-ui/dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@floating-ui/dom')>()
  return { ...actual, computePosition: computePositionMock }
})

function position(placement: Placement, arrow: { x?: number; y?: number }): ComputePositionReturn {
  return {
    x: 0,
    y: 0,
    placement,
    strategy: 'absolute',
    middlewareData: { arrow: { ...arrow, centerOffset: 0 } }
  }
}

const apps: App[] = []
const hosts: HTMLElement[] = []

function mountPop() {
  let update!: () => Promise<void>

  const host = document.createElement('div')
  document.body.appendChild(host)
  hosts.push(host)

  const app = createApp(
    defineComponent({
      setup() {
        const triggerRef = shallowRef<HTMLElement>()
        const contentRef = shallowRef<HTMLElement>()
        const arrowRef = shallowRef<HTMLElement>()

        update = usePop({ triggerRef, contentRef, arrowRef }).update

        return () =>
          h('div', [
            h('button', { ref: triggerRef }, 'trigger'),
            h('div', { ref: contentRef }, [h('div', { class: 'arrow', ref: arrowRef })])
          ])
      }
    })
  )
  app.mount(host)
  apps.push(app)

  const arrow = host.querySelector<HTMLElement>('.arrow')!
  return { update, arrow, content: arrow.parentElement! }
}

beforeEach(() => {
  computePositionMock.mockResolvedValue(position('top', {}))
})

afterEach(() => {
  apps.splice(0).forEach((app) => app.unmount())
  hosts.splice(0).forEach((host) => host.remove())
  vi.restoreAllMocks()
})

describe('usePop 箭头定位', () => {
  it('直接使用 floating-ui 返回的箭头偏移，不再重复扣减半径', async () => {
    computePositionMock.mockResolvedValue(position('top', { x: 7 }))
    const { update, arrow } = mountPop()

    await update()

    expect(arrow.style.left).toBe('7px')
    expect(arrow.style.bottom).toBe('-5px')
    expect(arrow.style.width).toBe('10px')
    expect(arrow.style.height).toBe('10px')
  })

  it('箭头偏移为 0 时仍写入内联样式', async () => {
    computePositionMock.mockResolvedValue(position('bottom', { x: 0 }))
    const { update, arrow } = mountPop()

    await update()

    expect(arrow.style.left).toBe('0px')
    expect(arrow.style.top).toBe('-5px')
  })

  it('left/right 放置使用 y 偏移，并清掉上一轴遗留的内联值', async () => {
    computePositionMock.mockResolvedValue(position('top', { x: 7 }))
    const { update, arrow } = mountPop()
    await update()
    expect(arrow.style.left).toBe('7px')

    computePositionMock.mockResolvedValue(position('left', { y: 3 }))
    await update()

    expect(arrow.style.top).toBe('3px')
    expect(arrow.style.right).toBe('-5px')
  })

  it('computePosition 执行前先写入箭头宽高', async () => {
    const { update, arrow } = mountPop()
    let sizeBeforeCompute: { width: string; height: string } | undefined

    computePositionMock.mockImplementationOnce(async () => {
      sizeBeforeCompute = { width: arrow.style.width, height: arrow.style.height }
      return position('top', { x: 0 })
    })

    await update()

    expect(sizeBeforeCompute).toEqual({ width: '10px', height: '10px' })
  })

  it('箭头的 padding 计入气泡圆角与 45° 旋转探出量', async () => {
    const { update, content } = mountPop()
    content.style.borderTopLeftRadius = '12px'
    content.style.borderBottomRightRadius = '8px'

    await update()

    const options = computePositionMock.mock.calls[0]![2] as {
      middleware: { name?: string; options?: { padding?: number } }[]
    }
    const arrowMiddleware = options.middleware.find((item) => item.name === 'arrow')
    expect(arrowMiddleware?.options?.padding).toBe(15)
  })

  it('placement 翻转后清空旧轴向内联偏移', async () => {
    computePositionMock.mockResolvedValue(position('top', { x: 0 }))
    const { update, arrow } = mountPop()
    await update()
    expect(arrow.style.bottom).toBe('-5px')

    computePositionMock.mockResolvedValue(position('bottom', { x: 0 }))
    await update()

    expect(arrow.style.top).toBe('-5px')
    expect(arrow.style.bottom).toBe('')
    expect(arrow.style.left).toBe('0px')
    expect(arrow.style.right).toBe('')
  })
})
