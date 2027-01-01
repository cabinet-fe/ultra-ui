// @vitest-environment happy-dom

import { resolve } from 'node:path'

import { compile, NodePackageImporter } from 'sass-embedded'
import { describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, ref } from 'vue'

import { USlider } from '..'
import { buildTicks, ratioToValue, snapValue, valueToRatio } from '../use-slider'

describe('use-slider math', () => {
  it('正确处理浮点步长、非整除刻度与零跨度区间', () => {
    expect(snapValue(0.30000000000000004, 0, 1, 0.1)).toBe(0.3)
    expect(snapValue(15, 0, 10, 1)).toBe(10)
    expect(snapValue(3, 5, 5, 1)).toBe(5)
    expect(valueToRatio(3, 5, 5)).toBe(0)
    expect(ratioToValue(0.67, 0, 3, 1)).toBe(2)
    expect(buildTicks(0, 3, 1)).toEqual([0, (1 / 3) * 100, (2 / 3) * 100, 100])
    expect(buildTicks(0, 10, 3)).toEqual([0, 30, 60, 90, 100])
    expect(buildTicks(5, 5, 1)).toEqual([])
    expect(buildTicks(0, 100)).toEqual([])
  })
})

describe('USlider', () => {
  it('最低档与未选中轨道保留中性底色，步进切档后整条着色', async () => {
    const style = document.createElement('style')
    style.textContent = compile(resolve(import.meta.dirname, '../style.scss'), {
      importers: [new NodePackageImporter('.')]
    }).css
    const host = document.createElement('div')
    host.style.cssText = '--u-color-disabled: gray; --u-color-primary: blue;'
    document.head.appendChild(style)
    document.body.appendChild(host)
    const step = ref<number>()
    const value = ref(50)
    const app = createApp({
      render: () => h(USlider, { modelValue: value.value, step: step.value })
    })
    app.mount(host)
    const track = host.querySelector('.u-slider__track')!
    try {
      expect(getComputedStyle(track).backgroundColor).toBe('gray')
      expect(getComputedStyle(host.querySelector('.u-slider__bar')!).backgroundColor).toBe('blue')
      step.value = 25
      await nextTick()
      expect(getComputedStyle(track).backgroundColor).toBe('blue')
      expect(host.querySelector('.u-slider__bar')).toBeNull()
      value.value = 0
      await nextTick()
      expect(getComputedStyle(track).backgroundColor).toBe('gray')
    } finally {
      app.unmount()
      host.remove()
      style.remove()
    }
  })

  it('单值无步长时从最小值填充到手柄，竖向从底部填充，回到起点清空进度', async () => {
    const vertical = ref(false)
    const host = document.createElement('div')
    const app = createApp({
      render: () => h(USlider, { min: 20, max: 100, modelValue: 40, vertical: vertical.value })
    })
    app.mount(host)
    const bar = host.querySelector<HTMLElement>('.u-slider__bar')!
    const thumb = host.querySelector<HTMLElement>('[role="slider"]')!
    expect(bar.style.left).toBe('0%')
    expect(bar.style.width).toBe('25%')
    expect(bar.style.width).toBe(thumb.style.left)

    vertical.value = true
    await nextTick()
    expect(bar.style.bottom).toBe('0%')
    expect(bar.style.height).toBe('25%')
    expect(bar.style.width).toBe('')

    thumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }))
    await nextTick()
    expect(bar.style.height).toBe('100%')

    thumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }))
    await nextTick()
    expect(host.querySelector('.u-slider__bar')).toBeNull()
    expect(host.querySelector('.u-slider.is-min')).toBeTruthy()
    app.unmount()
  })

  it('默认渲染统一胶囊滑块、按段数生成圆点刻度并支持键盘与 aria-valuetext', async () => {
    const labels = ['Off', 'Low', 'High', 'Extra']
    const value = ref(1)
    const host = document.createElement('div')
    document.body.appendChild(host)

    const app = createApp({
      render: () =>
        h(USlider, {
          min: 0,
          max: labels.length - 1,
          step: 1,
          modelValue: value.value,
          valueText: (v: number) => labels[v] ?? '',
          'onUpdate:modelValue': (v: number | [number, number]) => {
            if (typeof v === 'number') value.value = v
          }
        })
    })
    app.mount(host)
    await nextTick()

    const root = host.querySelector('.u-slider')!
    expect(root.querySelector('.u-slider__bar')).toBeFalsy()
    expect(root.querySelectorAll('.u-slider__tick')).toHaveLength(4)

    const thumb = root.querySelector<HTMLElement>('[role="slider"]')!
    expect(thumb.getAttribute('aria-valuemin')).toBe('0')
    expect(thumb.getAttribute('aria-valuemax')).toBe('3')
    expect(thumb.getAttribute('aria-valuenow')).toBe('1')
    expect(thumb.getAttribute('aria-valuetext')).toBe('Low')
    expect(thumb.style.left).toBe(`${(1 / 3) * 100}%`)

    thumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await nextTick()
    expect(value.value).toBe(2)
    expect(thumb.getAttribute('aria-valuetext')).toBe('High')

    thumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
    await nextTick()
    expect(value.value).toBe(3)
    expect(thumb.style.left).toBe('100%')

    thumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
    await nextTick()
    expect(value.value).toBe(0)
    expect(thumb.style.left).toBe('0%')
    expect(root.classList.contains('is-min')).toBe(true)
    expect(root.querySelector('.u-slider__background')).toBeNull()

    app.unmount()
    host.remove()
  })

  it('步进模式按实际数值设置整条滑轨背景，最低档的中性底色可覆盖', async () => {
    const backgrounds = ref<Record<number, string>>({
      1.5: 'var(--u-color-info)',
      2: 'linear-gradient(90deg, var(--u-color-info), var(--u-color-primary))'
    })
    const disabled = ref(false)
    const host = document.createElement('div')
    const app = createApp({
      render: () =>
        h(
          USlider,
          {
            min: 1,
            max: 2,
            step: 0.5,
            trackBackgrounds: backgrounds.value,
            disabled: disabled.value
          },
          { background: ({ value }: { value: number }) => h('span', value) }
        )
    })
    app.mount(host)
    const root = host.querySelector('.u-slider')!
    const track = host.querySelector<HTMLElement>('.u-slider__track')!
    const thumb = host.querySelector<HTMLElement>('[role="slider"]')!
    const background = () => track.style.getPropertyValue('--u-slider-track-bg')
    const layer = track.querySelector('.u-slider__background')!
    expect(root.classList.contains('is-min')).toBe(true)
    expect(layer.getAttribute('aria-hidden')).toBe('true')
    expect(layer.textContent).toBe('1')

    thumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    await nextTick()
    expect(background()).toBe(backgrounds.value[1.5])
    expect(layer.textContent).toBe('1.5')
    thumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }))
    await nextTick()
    expect(background()).toBe(backgrounds.value[2])
    expect(layer.textContent).toBe('2')

    backgrounds.value = {}
    await nextTick()
    expect(background()).toBe('')
    expect(root.classList.contains('is-min')).toBe(false)
    thumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }))
    await nextTick()
    expect(root.classList.contains('is-min')).toBe(true)
    backgrounds.value[1] = 'var(--u-color-primary)'
    await nextTick()
    expect(background()).toBe(backgrounds.value[1])
    expect(root.classList.contains('is-min')).toBe(false)
    disabled.value = true
    await nextTick()
    expect(background()).toBe('')
    expect(track.querySelector('.u-slider__background')).toBeNull()
    app.unmount()
  })

  it('支持轨道点击跳转、拖动且拖动中不重复调用 getBoundingClientRect', async () => {
    const value = ref(0)
    const host = document.createElement('div')
    document.body.appendChild(host)

    const app = createApp({
      render: () =>
        h(USlider, {
          min: 0,
          max: 3,
          step: 1,
          modelValue: value.value,
          'onUpdate:modelValue': (v: number | [number, number]) => {
            if (typeof v === 'number') value.value = v
          }
        })
    })
    app.mount(host)
    await nextTick()

    const track = host.querySelector<HTMLElement>('.u-slider__track')!
    const rail = host.querySelector<HTMLElement>('.u-slider__rail')!
    const rectSpy = vi
      .spyOn(rail, 'getBoundingClientRect')
      .mockReturnValue({
        left: 0,
        right: 300,
        top: 0,
        bottom: 30,
        width: 300,
        height: 30,
        x: 0,
        y: 0,
        toJSON: () => ({})
      })

    track.dispatchEvent(new PointerEvent('pointerdown', { button: 0, clientX: 200, bubbles: true }))
    await nextTick()
    expect(value.value).toBe(2)

    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 100, bubbles: true }))
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 300, bubbles: true }))
    await nextTick()
    expect(value.value).toBe(3)
    expect(rectSpy).toHaveBeenCalledTimes(1)

    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))
    await nextTick()

    // 范围滑块渲染高亮区间条且交叉拖动保持升序输出
    app.unmount()
    const range = ref<[number, number]>([20, 60])
    const rangeApp = createApp({
      render: () =>
        h(USlider, {
          range: true,
          min: 0,
          max: 100,
          step: 10,
          modelValue: range.value,
          'onUpdate:modelValue': (v: number | [number, number]) => {
            if (Array.isArray(v)) range.value = v
          }
        })
    })
    rangeApp.mount(host)
    await nextTick()

    expect(host.querySelector('.u-slider__bar')).toBeTruthy()
    const rangeRail = host.querySelector<HTMLElement>('.u-slider__rail')!
    vi.spyOn(rangeRail, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      right: 100,
      top: 0,
      bottom: 30,
      width: 100,
      height: 30,
      x: 0,
      y: 0,
      toJSON: () => ({})
    })

    const thumbs = host.querySelectorAll<HTMLElement>('[role="slider"]')
    thumbs[0]!.dispatchEvent(
      new PointerEvent('pointerdown', { button: 0, clientX: 20, bubbles: true })
    )
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 80, bubbles: true }))
    await nextTick()
    expect(range.value).toEqual([60, 80])
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))

    rangeApp.unmount()
    host.remove()
  })
})
