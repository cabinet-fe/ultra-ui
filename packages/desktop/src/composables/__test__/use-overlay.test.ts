// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { effectScope, nextTick, ref } from 'vue'

import { useOverlay } from '../use-overlay'

const stops: Array<() => void> = []

afterEach(() => {
  for (const stop of stops.splice(0)) stop()
  document.body.style.overflow = ''
  document.body.style.paddingRight = ''
  document.body.innerHTML = ''
})

function panelWith(ids: string[]) {
  const panel = document.createElement('div')
  panel.tabIndex = -1
  for (const id of ids) {
    const button = document.createElement('button')
    button.id = id
    panel.append(button)
  }
  document.body.append(panel)
  return panel
}

function openOverlay(
  options: {
    panel?: HTMLElement
    closeOnEsc?: boolean
    lockScroll?: boolean
    trapFocus?: boolean
  } = {}
) {
  const visible = ref(true)
  const onClose = vi.fn(() => {
    visible.value = false
  })
  const scope = effectScope()
  scope.run(() => {
    useOverlay({
      visible: () => visible.value,
      panel: () => options.panel,
      onClose,
      ...(options.closeOnEsc === undefined ? {} : { closeOnEsc: () => options.closeOnEsc! }),
      ...(options.lockScroll === undefined ? {} : { lockScroll: () => options.lockScroll! }),
      ...(options.trapFocus === undefined ? {} : { trapFocus: () => options.trapFocus! })
    })
  })
  const stop = () => scope.stop()
  stops.push(stop)
  return { visible, onClose, stop }
}

describe('useOverlay', () => {
  it('Esc 只关闭最上层，关掉之后再关闭下一层', async () => {
    const bottom = openOverlay()
    const top = openOverlay()

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()

    expect(top.onClose).toHaveBeenCalledTimes(1)
    expect(bottom.onClose).not.toHaveBeenCalled()
    expect(top.visible.value).toBe(false)
    expect(bottom.visible.value).toBe(true)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()

    expect(bottom.onClose).toHaveBeenCalledTimes(1)
    expect(bottom.visible.value).toBe(false)
  })

  it('closeOnEsc 为 false，或 Esc 已被阻止时不关闭', () => {
    const blocked = openOverlay()
    const event = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })
    event.preventDefault()
    document.dispatchEvent(event)
    expect(blocked.onClose).not.toHaveBeenCalled()

    const kept = openOverlay({ closeOnEsc: false })
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(kept.onClose).not.toHaveBeenCalled()
    expect(kept.visible.value).toBe(true)
  })

  it('嵌套打开只锁一次 body 滚动，全部关闭或销毁后恢复', async () => {
    const first = openOverlay()
    const second = openOverlay()
    expect(document.body.style.overflow).toBe('hidden')

    second.visible.value = false
    await nextTick()
    expect(document.body.style.overflow).toBe('hidden')

    first.stop()
    expect(document.body.style.overflow).toBe('')

    const alone = openOverlay({ lockScroll: false })
    expect(document.body.style.overflow).toBe('')
    alone.stop()
  })

  it('打开时把焦点移入面板，关闭后回到打开前的元素', async () => {
    const trigger = document.createElement('button')
    document.body.append(trigger)
    trigger.focus()

    const panel = panelWith(['ok'])
    const ctx = openOverlay({ panel })

    await vi.waitFor(() => {
      expect(document.activeElement).toBe(panel.querySelector('#ok'))
    })

    ctx.visible.value = false
    await nextTick()
    expect(document.activeElement).toBe(trigger)
  })

  it('trapFocus 为 false 时不抢焦点', async () => {
    const trigger = document.createElement('button')
    document.body.append(trigger)
    trigger.focus()

    openOverlay({ panel: panelWith(['ok']), trapFocus: false })
    await nextTick()
    await nextTick()

    expect(document.activeElement).toBe(trigger)
  })

  it('Tab 与 Shift+Tab 在面板内循环；没有可聚焦元素时焦点留在面板', async () => {
    const panel = panelWith(['first', 'second'])
    openOverlay({ panel })
    const first = panel.querySelector<HTMLElement>('#first')!
    const second = panel.querySelector<HTMLElement>('#second')!

    await vi.waitFor(() => {
      expect(document.activeElement).toBe(first)
    })

    second.focus()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }))
    expect(document.activeElement).toBe(first)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true }))
    expect(document.activeElement).toBe(second)

    const empty = document.createElement('div')
    empty.tabIndex = -1
    document.body.append(empty)
    openOverlay({ panel: empty })
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(empty)
    })

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }))
    expect(document.activeElement).toBe(empty)
  })

  it('作用域销毁后不再响应 Esc', () => {
    const ctx = openOverlay()
    ctx.stop()

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(ctx.onClose).not.toHaveBeenCalled()
  })
})
