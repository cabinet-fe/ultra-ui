// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick, ref, type VNodeChild } from 'vue'

import UBadge from '../badge.vue'

function mountBadge(props: Record<string, unknown> = {}, slotContent?: () => VNodeChild) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const app = createApp({
    render: () => h(UBadge, props, slotContent ? { default: slotContent } : undefined)
  })
  app.mount(host)

  return {
    root: () => host.querySelector<HTMLElement>('.u-badge')!,
    sup: () => host.querySelector<HTMLElement>('.u-badge__sup'),
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('UBadge', () => {
  it('正常渲染数值与 max 截断，字符串不受 max 影响', () => {
    const numCtx = mountBadge({ value: 5 }, () => '消息')
    expect(numCtx.sup()!.textContent?.trim()).toBe('5')
    numCtx.unmount()

    const maxCtx = mountBadge({ value: 120 }, () => '消息')
    expect(maxCtx.sup()!.textContent?.trim()).toBe('99+')
    maxCtx.unmount()

    const customMaxCtx = mountBadge({ value: 50, max: 49 }, () => '消息')
    expect(customMaxCtx.sup()!.textContent?.trim()).toBe('49+')
    customMaxCtx.unmount()

    const strCtx = mountBadge({ value: '120', max: 49 }, () => '消息')
    expect(strCtx.sup()!.textContent?.trim()).toBe('120')
    strCtx.unmount()
  })

  it('dot 模式隐藏文本并输出 is-dot 类，hidden 控制 sup 渲染', () => {
    const dotCtx = mountBadge({ value: 9, dot: true }, () => '通知')
    const sup = dotCtx.sup()!
    expect(sup.classList.contains('is-dot')).toBe(true)
    expect(sup.textContent?.trim()).toBe('')
    dotCtx.unmount()

    const hiddenCtx = mountBadge({ value: 9, hidden: true }, () => '通知')
    expect(hiddenCtx.sup()).toBeNull()
    hiddenCtx.unmount()
  })

  it('无默认插槽进入独立行内模式 (is-standalone)，有插槽时不输出', () => {
    const standalone = mountBadge({ value: 8 })
    expect(standalone.root().classList.contains('is-standalone')).toBe(true)
    expect(standalone.sup()!.classList.contains('is-standalone')).toBe(true)
    standalone.unmount()

    const wrapped = mountBadge({ value: 8 }, () => h('span', '宿主'))
    expect(wrapped.root().classList.contains('is-standalone')).toBe(false)
    expect(wrapped.sup()!.classList.contains('is-standalone')).toBe(false)
    wrapped.unmount()
  })

  it('position 仅在非默认右上角时输出角落修饰符类', () => {
    const def = mountBadge({ value: 1 }, () => 'A')
    expect(def.sup()!.classList.contains('u-badge__sup--top-right')).toBe(false)
    def.unmount()

    for (const pos of ['top-left', 'bottom-right', 'bottom-left'] as const) {
      const ctx = mountBadge({ value: 1, position: pos }, () => 'A')
      expect(ctx.sup()!.classList.contains(`u-badge__sup--${pos}`)).toBe(true)
      ctx.unmount()
    }
  })

  it('inset 与 overlap="circular" 输出对应修饰符类', () => {
    const rectCtx = mountBadge({ value: 1, overlap: 'rectangular' }, () => 'A')
    expect(rectCtx.sup()!.classList.contains('is-circular')).toBe(false)
    expect(rectCtx.sup()!.classList.contains('is-inset')).toBe(false)
    rectCtx.unmount()

    const insetCircCtx = mountBadge({ value: 1, inset: true, overlap: 'circular' }, () => 'A')
    expect(insetCircCtx.sup()!.classList.contains('is-inset')).toBe(true)
    expect(insetCircCtx.sup()!.classList.contains('is-circular')).toBe(true)
    insetCircCtx.unmount()
  })

  it('默认路径不生成内联 style 与 zIndex 污染，offset 以 CSS 变量注入', () => {
    const plain = mountBadge({ value: 3 }, () => 'A')
    expect(plain.sup()!.getAttribute('style')).toBeNull()
    plain.unmount()

    const numOffset = mountBadge({ value: 3, offset: [-4, 6] }, () => 'A')
    const numSup = numOffset.sup()!
    expect(numSup.style.getPropertyValue('--u-badge-ox')).toBe('-4px')
    expect(numSup.style.getPropertyValue('--u-badge-oy')).toBe('6px')
    expect(numSup.style.zIndex).toBe('')
    numOffset.unmount()

    const zeroAndUnitOffset = mountBadge({ value: 3, offset: [0, '0.25rem'] }, () => 'A')
    const zeroSup = zeroAndUnitOffset.sup()!
    expect(zeroSup.style.getPropertyValue('--u-badge-ox')).toBe('0px')
    expect(zeroSup.style.getPropertyValue('--u-badge-oy')).toBe('0.25rem')
    zeroAndUnitOffset.unmount()

    const strZeroOffset = mountBadge({ value: 3, offset: ['0', 2] }, () => 'A')
    expect(strZeroOffset.sup()!.style.getPropertyValue('--u-badge-ox')).toBe('0px')
    expect(strZeroOffset.sup()!.style.getPropertyValue('--u-badge-oy')).toBe('2px')
    strZeroOffset.unmount()
  })

  it('color 响应式更新', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const color = ref('#2563eb')

    const app = createApp({
      render: () => h(UBadge, { value: 2, color: color.value }, { default: () => '消息' })
    })
    app.mount(host)

    const sup = host.querySelector<HTMLElement>('.u-badge__sup')!
    expect(sup.style.backgroundColor).toBe('#2563eb')

    color.value = '#16a34a'
    await nextTick()
    expect(sup.style.backgroundColor).toBe('#16a34a')

    app.unmount()
    host.remove()
  })
})
