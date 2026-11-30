// @vitest-environment happy-dom

import { afterEach, describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick } from 'vue'

import type { FloatButtonItem } from '../../../types'
import UFloatButton from '../float-button.vue'

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

const items: FloatButtonItem[] = [
  { key: 'star', name: '收藏' },
  { key: 'help', name: '帮助' },
  { key: 'top', name: '顶部', type: 'danger' }
]

const cleanups: Array<() => void> = []

function mountFloatButton(props: { items?: FloatButtonItem[] } = { items }) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const clicked: string[] = []

  const app = createApp({
    render() {
      return h(UFloatButton, {
        ...props,
        onClick: (key: string) => {
          clicked.push(key)
        }
      })
    }
  })

  app.mount(host)

  const unmount = () => {
    app.unmount()
    host.remove()
  }
  cleanups.push(unmount)

  return { clicked, unmount }
}

afterEach(() => {
  while (cleanups.length) {
    cleanups.pop()?.()
  }
})

describe('UFloatButton', () => {
  it('teleports items to body and marks the first item as is-first', () => {
    mountFloatButton()

    const container = document.body.querySelector('.u-float-button')
    expect(container).not.toBeNull()

    const buttons = container!.querySelectorAll<HTMLButtonElement>('.u-float-button__item')
    expect(buttons.length).toBe(3)
    expect(buttons[0]!.classList.contains('is-first')).toBe(true)
    expect(buttons[1]!.classList.contains('is-first')).toBe(false)
    expect(buttons[0]!.textContent?.trim()).toBe('收')
  })

  it('emits click with item key when an item button is clicked', () => {
    const { clicked } = mountFloatButton()

    const buttons = document.body.querySelectorAll<HTMLButtonElement>('.u-float-button__item')
    buttons[0]!.click()
    buttons[2]!.click()

    expect(clicked).toEqual(['star', 'top'])
  })

  it('expands on mouseenter and guards against fast mouseleave before animation frames', async () => {
    mountFloatButton()

    const container = document.body.querySelector<HTMLElement>('.u-float-button')!
    const buttons = container.querySelectorAll<HTMLElement>('.u-float-button__item')

    // 快速移入并立即移出：不应残留 is-hovered
    container.dispatchEvent(new MouseEvent('mouseenter'))
    expect(buttons[1]!.style.display).toBe('flex')
    container.dispatchEvent(new MouseEvent('mouseleave'))

    await nextFrame()
    await nextFrame()
    await nextTick()

    expect(buttons[1]!.classList.contains('is-hovered')).toBe(false)

    // 正常悬停展开后再移出
    container.dispatchEvent(new MouseEvent('mouseenter'))
    await nextFrame()
    await nextFrame()
    await nextTick()

    expect(buttons[0]!.classList.contains('is-hovered')).toBe(true)
    expect(buttons[1]!.classList.contains('is-hovered')).toBe(true)

    container.dispatchEvent(new MouseEvent('mouseleave'))
    await nextTick()

    expect(buttons[0]!.classList.contains('is-hovered')).toBe(false)
    expect(buttons[1]!.classList.contains('is-hovered')).toBe(false)
  })
})
