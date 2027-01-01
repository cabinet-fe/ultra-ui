// @vitest-environment happy-dom

import { describe, expect, it, vi } from 'vite-plus/test'
import { computed, effectScope, nextTick, reactive, ref } from 'vue'

import { useNumberInput, type NumberInputSharedProps } from '../use-number-input'

function mount(config: NumberInputSharedProps = {}, options: { input?: HTMLInputElement } = {}) {
  const props = reactive<NumberInputSharedProps>({ ...config })
  const committed = ref<number | undefined>(config.modelValue)
  const events: string[] = []
  let disabled = false
  let clearVisible = true

  const model = computed({
    get: () => committed.value,
    set: (value) => {
      committed.value = value
      props.modelValue = value
    }
  })

  const scope = effectScope()
  const api = scope.run(() =>
    useNumberInput({
      props,
      model,
      getInputEl: () => options.input,
      isDisabled: () => disabled,
      showClear: () => clearVisible,
      onClear: () => events.push('clear'),
      onChange: (value) => events.push(`change:${value}`)
    })
  )!

  return {
    props,
    model,
    api,
    events,
    setDisabled(value: boolean) {
      disabled = value
    },
    setClearVisible(value: boolean) {
      clearVisible = value
    },
    stop() {
      scope.stop()
    }
  }
}

describe('useNumberInput', () => {
  it('展示空值、0、负数与小数', () => {
    const empty = mount({})
    expect(empty.api.displayed.value).toBe('')
    empty.stop()

    const zero = mount({ modelValue: 0 })
    expect(zero.api.displayed.value).toBe('0')
    zero.stop()

    const negative = mount({ modelValue: -12.5 })
    expect(negative.api.displayed.value).toBe('-12.5')
    negative.stop()

    const rounded = mount({ modelValue: 1.239, precision: 2 })
    expect(rounded.api.displayed.value).toBe('1.24')
    rounded.stop()

    const padded = mount({ modelValue: 1.2, minPrecision: 2, maxPrecision: 2 })
    expect(padded.api.displayed.value).toBe('1.20')
    padded.stop()
  })

  it('编辑中间态保留原始输入，失焦后按模型格式化展示', async () => {
    const ctx = mount({ modelValue: 0 })

    ctx.api.handleFocus()

    ctx.api.handleUpdateModelValue('1.')
    expect(ctx.model.value).toBe(1)
    expect(ctx.api.displayed.value).toBe('1.')

    ctx.api.handleUpdateModelValue('1.2')
    expect(ctx.model.value).toBe(1.2)
    expect(ctx.api.displayed.value).toBe('1.2')

    ctx.api.handleUpdateModelValue('0')
    expect(ctx.model.value).toBe(0)
    expect(ctx.api.displayed.value).toBe('0')

    ctx.api.handleBlur()
    await nextTick()
    expect(ctx.api.displayed.value).toBe('0')

    ctx.stop()
  })

  it('负号中间态在失焦后清空，非法文本回退到当前模型值', async () => {
    const empty = mount({})

    empty.api.handleFocus()
    empty.api.handleUpdateModelValue('-')
    expect(empty.model.value).toBeUndefined()
    expect(empty.api.displayed.value).toBe('-')

    empty.api.handleBlur()
    await nextTick()
    expect(empty.api.displayed.value).toBe('')
    empty.stop()

    const ctx = mount({ modelValue: 5 })

    ctx.api.handleFocus()
    ctx.api.handleUpdateModelValue('abc')
    expect(ctx.model.value).toBe(5)
    expect(ctx.api.displayed.value).toBe('abc')

    ctx.api.handleBlur()
    await nextTick()
    expect(ctx.api.displayed.value).toBe('5')
    ctx.stop()
  })

  it('聚焦时按精度修正模型，失焦后按当前模型格式化', async () => {
    const ctx = mount({ modelValue: 1.239, precision: 2 })

    expect(ctx.api.displayed.value).toBe('1.24')
    ctx.api.handleFocus()
    expect(ctx.model.value).toBe(1.24)

    ctx.api.handleUpdateModelValue('2')
    expect(ctx.model.value).toBe(2)
    expect(ctx.api.displayed.value).toBe('2')

    ctx.api.handleBlur()
    await nextTick()
    expect(ctx.model.value).toBe(2)
    expect(ctx.api.displayed.value).toBe('2.00')

    // 字段绑定时，props.modelValue 不代表当前值
    ctx.props.modelValue = 1.24
    ctx.api.handleBlur()
    await nextTick()
    expect(ctx.model.value).toBe(2)
    expect(ctx.api.displayed.value).toBe('2.00')

    ctx.stop()
  })

  it('存在 multiple 时聚焦按原始值精度修正', () => {
    const ctx = mount({ modelValue: 10, multiple: 3, precision: 2 })

    ctx.api.handleFocus()
    expect(ctx.model.value).toBe(9.99)

    ctx.stop()
  })

  it('存在 multiple 时按原始值判断上下限并约束步进与输入', async () => {
    const input = document.createElement('input')
    const ctx = mount({ modelValue: 8, multiple: 2, min: 4, max: 5, step: 1 }, { input })

    expect(ctx.api.increasable.value).toBe(true)
    expect(ctx.api.reducible.value).toBe(false)
    expect(ctx.api.displayed.value).toBe('4')

    ctx.api.increase()
    expect(ctx.model.value).toBe(10)
    expect(input.value).toBe('5')
    expect(ctx.api.increasable.value).toBe(false)
    expect(ctx.api.reducible.value).toBe(true)

    ctx.api.increase()
    expect(ctx.model.value).toBe(10)

    ctx.api.decrease()
    expect(ctx.model.value).toBe(8)
    expect(input.value).toBe('4')

    ctx.api.handleFocus()
    ctx.api.handleUpdateModelValue('3')
    expect(ctx.model.value).toBe(8)
    expect(ctx.api.displayed.value).toBe('3')

    ctx.api.handleUpdateModelValue('9')
    expect(ctx.model.value).toBe(10)

    ctx.api.handleBlur()
    await nextTick()
    expect(ctx.api.displayed.value).toBe('5')

    ctx.stop()
  })

  it('货币格式实时编辑并保持光标位置', () => {
    const input = document.createElement('input')
    document.body.appendChild(input)

    const ctx = mount({ currency: true }, { input })

    try {
      input.focus()

      input.value = '1234'
      input.setSelectionRange(4, 4)
      ctx.api.handleUpdateModelValue('1234')
      expect([input.value, input.selectionStart, ctx.api.displayed.value, ctx.model.value]).toEqual(
        ['1,234', 5, '1,234', 1234]
      )

      input.value = '1,9234'
      input.setSelectionRange(3, 3)
      ctx.api.handleUpdateModelValue('1,9234')
      expect([input.value, input.selectionStart, ctx.model.value]).toEqual(['19,234', 2, 19234])

      input.value = '-1234.50'
      input.setSelectionRange(8, 8)
      ctx.api.handleUpdateModelValue('-1234.50')
      expect([input.value, input.selectionStart, ctx.model.value]).toEqual([
        '-1,234.50',
        9,
        -1234.5
      ])

      input.value = '-1,2a34.50'
      input.setSelectionRange(5, 5)
      ctx.api.handleUpdateModelValue('-1,2a34.50')
      expect([input.value, input.selectionStart, ctx.model.value]).toEqual([
        '-1,234.50',
        4,
        -1234.5
      ])
    } finally {
      ctx.stop()
      input.remove()
    }

    const noInput = mount({ currency: true })
    noInput.api.handleUpdateModelValue('¥ 1234.5.0')
    expect(noInput.model.value).toBe(1234.5)
    expect(noInput.api.displayed.value).toBe('1,234.50')
    noInput.stop()
  })

  it('步长为 1 时步进立即回写输入框且不播放动画', () => {
    const input = document.createElement('input')
    const raf = vi.spyOn(globalThis, 'requestAnimationFrame')
    const ctx = mount({ modelValue: 1, step: 1 }, { input })

    try {
      ctx.api.increase()
      expect(ctx.model.value).toBe(2)
      expect(input.value).toBe('2')
      expect(raf).not.toHaveBeenCalled()

      ctx.api.decrease()
      expect(ctx.model.value).toBe(1)
      expect(input.value).toBe('1')
    } finally {
      raf.mockRestore()
      ctx.stop()
    }
  })

  it('步长大于 1 时通过动画更新输入框，完成后落到目标值', () => {
    const input = document.createElement('input')
    let frame: FrameRequestCallback | undefined
    const raf = vi.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((callback) => {
      frame = callback
      return 1
    })
    const cancel = vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {})

    const ctx = mount({ modelValue: 0, step: 5 }, { input })

    try {
      input.value = '0'
      ctx.api.increase()
      expect(ctx.model.value).toBe(5)
      expect(input.value).toBe('0')
      expect(raf).toHaveBeenCalledTimes(1)

      frame?.(performance.now() + 1000)
      expect(input.value).toBe('5')
    } finally {
      raf.mockRestore()
      cancel.mockRestore()
      ctx.stop()
    }
  })

  it('禁用时阻止步进与键盘步进，但保留事件阻止默认行为', () => {
    const ctx = mount({ modelValue: 1, step: 1 })

    ctx.setDisabled(true)
    ctx.api.increase()
    ctx.api.decrease()
    const event = new KeyboardEvent('keydown', { key: 'ArrowUp', cancelable: true })
    ctx.api.handleKeydown(event)

    expect(event.defaultPrevented).toBe(true)
    expect(ctx.model.value).toBe(1)

    ctx.setDisabled(false)
    ctx.api.handleKeydown(new KeyboardEvent('keydown', { key: 'ArrowUp', cancelable: true }))
    expect(ctx.model.value).toBe(2)

    ctx.api.handleKeydown(new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true }))
    expect(ctx.model.value).toBe(1)

    ctx.api.handleChange()
    expect(ctx.events).toEqual(['change:1'])

    ctx.stop()
  })

  it('未开启步进时不处理方向键', () => {
    const ctx = mount({ modelValue: 1 })
    const event = new KeyboardEvent('keydown', { key: 'ArrowUp', cancelable: true })

    ctx.api.handleKeydown(event)
    expect(event.defaultPrevented).toBe(false)
    expect(ctx.model.value).toBe(1)

    ctx.stop()
  })

  it('清除受可见性控制，先更新模型再触发清除事件', () => {
    const ctx = mount({ modelValue: 5 })

    ctx.setClearVisible(false)
    ctx.api.handleClear()
    expect(ctx.model.value).toBe(5)
    expect(ctx.api.displayed.value).toBe('5')
    expect(ctx.events).toEqual([])

    ctx.setClearVisible(true)
    ctx.api.handleClear()
    expect(ctx.model.value).toBeUndefined()
    expect(ctx.api.displayed.value).toBe('')
    expect(ctx.events).toEqual(['clear'])

    ctx.stop()
  })

  it('清除事件顺序：模型更新先于 clear', () => {
    const events: string[] = []
    const raw = ref<number | undefined>(5)
    const model = computed({
      get: () => raw.value,
      set: (value) => {
        events.push(`update:${value}`)
        raw.value = value
      }
    })
    const props = reactive<NumberInputSharedProps>({ modelValue: 5 })
    const scope = effectScope()
    const api = scope.run(() =>
      useNumberInput({ props, model, showClear: () => true, onClear: () => events.push('clear') })
    )!

    expect(api.displayed.value).toBe('5')
    api.handleClear()
    expect(events).toEqual(['update:undefined', 'clear'])

    scope.stop()
  })
})
