// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick } from 'vue'

import { UAiSessionNav } from '..'
import type { AiSessionNavItem, AiSessionNavProps } from '../../../types'

let warnSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  const injectionWarnings = warnSpy.mock.calls.filter((args) =>
    args.some(
      (arg) => typeof arg === 'string' && (arg.includes('injection') || arg.includes('AiChatDIKey'))
    )
  )
  expect(injectionWarnings).toEqual([])
  warnSpy.mockRestore()
})

function mountNav(props: AiSessionNavProps & Record<string, unknown>) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render: () => h(UAiSessionNav, props) })
  app.mount(host)
  return {
    host,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

const ITEMS: AiSessionNavItem[] = [
  { key: 't1', index: 10, question: '第一轮问题', answer: '第一轮答复' },
  { key: 't2', index: 20, question: '第二轮问题' },
  { key: 't3', index: 30, question: '第三轮问题', answer: '第三轮答复' }
]

const WAVE_ITEMS: AiSessionNavItem[] = Array.from({ length: 6 }, (_, i) => ({
  key: `t${i + 1}`,
  index: i * 10,
  question: `第 ${i + 1} 轮问题`,
  answer: `第 ${i + 1} 轮答复`
}))

describe('UAiSessionNav', () => {
  it('按 minItems 与 scrollable 条件显隐，并支持 placement 方向类', () => {
    const tooFew = mountNav({ items: ITEMS.slice(0, 2), scrollable: true })
    expect(tooFew.host.querySelector('.u-ai-session-nav')).toBeFalsy()
    tooFew.unmount()

    const notScrollable = mountNav({ items: ITEMS, scrollable: false })
    expect(notScrollable.host.querySelector('.u-ai-session-nav')).toBeFalsy()
    notScrollable.unmount()

    // 默认 placement 为 left
    const defaultLeft = mountNav({ items: ITEMS.slice(0, 2), minItems: 2, scrollable: true })
    expect(defaultLeft.host.querySelector('.u-ai-session-nav--left')).toBeTruthy()
    expect(defaultLeft.host.querySelector('.u-ai-session-nav--right')).toBeFalsy()
    expect(defaultLeft.host.querySelectorAll('.u-ai-session-nav__tick')).toHaveLength(2)
    expect(defaultLeft.host.querySelector('.u-ai-session-nav__dot')).toBeFalsy()
    defaultLeft.unmount()

    // 显式 placement="right"
    const rightPlaced = mountNav({ items: ITEMS, placement: 'right', scrollable: true })
    expect(rightPlaced.host.querySelector('.u-ai-session-nav--right')).toBeTruthy()
    expect(rightPlaced.host.querySelector('.u-ai-session-nav--left')).toBeFalsy()
    rightPlaced.unmount()
  })

  it('按循环下标判定已读态 is-read（不受外部 item.index 影响），hover 展示 tooltip，点击触发 jump', async () => {
    const onJump = vi.fn()
    const { host, unmount } = mountNav({ items: ITEMS, activeKey: 't2', scrollable: true, onJump })

    const ticks = [...host.querySelectorAll<HTMLButtonElement>('.u-ai-session-nav__tick')]
    expect(ticks[0]?.classList.contains('is-read')).toBe(true)
    expect(ticks[0]?.classList.contains('is-active')).toBe(false)
    expect(ticks[1]?.classList.contains('is-active')).toBe(true)
    expect(ticks[1]?.getAttribute('aria-current')).toBe('true')
    expect(ticks[0]?.getAttribute('aria-current')).toBeNull()
    expect(ticks[1]?.classList.contains('is-read')).toBe(false)
    expect(ticks[2]?.classList.contains('is-active')).toBe(false)
    expect(ticks[2]?.classList.contains('is-read')).toBe(false)

    // hover 第 1 项显示提问与回答 tooltip，不含旧「问/答」标签
    const navItems = host.querySelectorAll<HTMLElement>('.u-ai-session-nav__item')
    navItems[0]!.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }))
    await nextTick()
    const tip1 = host.querySelector('.u-ai-session-nav__tooltip')!
    expect(tip1.getAttribute('role')).toBe('tooltip')
    expect(tip1.querySelector('.u-ai-session-nav__tooltip-q')?.textContent).toBe('第一轮问题')
    expect(tip1.querySelector('.u-ai-session-nav__tooltip-a')?.textContent).toBe('第一轮答复')
    expect(tip1.querySelector('.u-ai-session-nav__tooltip-label')).toBeFalsy()
    expect(tip1.querySelector('.u-ai-session-nav__tooltip-row')).toBeFalsy()

    // nav 触发 mouseleave 后隐藏 tooltip
    host
      .querySelector<HTMLElement>('.u-ai-session-nav')!
      .dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }))
    await nextTick()
    expect(host.querySelector('.u-ai-session-nav__tooltip')).toBeFalsy()

    // hover 无 answer 项只展示提问
    navItems[1]!.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }))
    await nextTick()
    const tip2 = host.querySelector('.u-ai-session-nav__tooltip')!
    expect(tip2.querySelector('.u-ai-session-nav__tooltip-q')?.textContent).toBe('第二轮问题')
    expect(tip2.querySelector('.u-ai-session-nav__tooltip-a')).toBeFalsy()

    // 点击刻度线触发 jump
    ticks[2]!.click()
    expect(onJump).toHaveBeenCalledWith('t3')
    unmount()
  })

  it('按波峰距离标注 data-distance：静息以 activeKey 为中心，悬浮跟随并随 nav mouseleave 回落', async () => {
    const { host, unmount } = mountNav({ items: WAVE_ITEMS, activeKey: 't3', scrollable: true })

    const ticks = () => [...host.querySelectorAll<HTMLButtonElement>('.u-ai-session-nav__tick')]
    const distances = () => ticks().map((tick) => tick.getAttribute('data-distance'))

    // 以第 3 项（索引 2）为波峰：d <= 2 标注 0/1/2，远距无属性
    expect(distances()).toEqual(['2', '1', '0', '1', '2', null])

    // 悬浮第 5 项（索引 4）时波峰切到悬浮项
    const navItems = host.querySelectorAll<HTMLElement>('.u-ai-session-nav__item')
    navItems[4]!.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }))
    await nextTick()
    expect(distances()).toEqual([null, null, '2', '1', '0', '1'])

    // nav 触发 mouseleave 后回落到 activeKey
    host
      .querySelector<HTMLElement>('.u-ai-session-nav')!
      .dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }))
    await nextTick()
    expect(distances()).toEqual(['2', '1', '0', '1', '2', null])

    // activeKey 缺失且无悬浮时不标注距离
    unmount()
    const noActive = mountNav({ items: WAVE_ITEMS, scrollable: true })
    expect(
      [...noActive.host.querySelectorAll('.u-ai-session-nav__tick')].map((tick) =>
        tick.getAttribute('data-distance')
      )
    ).toEqual([null, null, null, null, null, null])
    noActive.unmount()
  })
})
