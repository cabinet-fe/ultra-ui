// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick, ref } from 'vue'

import UNumberInput from '../number-input.vue'

function mountNumberInput(props: Record<string, unknown>) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const model = ref(props.modelValue as number | undefined)
  const events: string[] = []
  const app = createApp({
    render() {
      return h(UNumberInput, {
        ...props,
        modelValue: model.value,
        'onUpdate:modelValue': (value: number | undefined) => {
          events.push(`update:${value}`)
          model.value = value
        },
        onChange: (value: number | undefined) => {
          events.push(`change:${value}`)
        },
        onClear: () => {
          events.push('clear')
        }
      })
    }
  })

  app.mount(host)

  return {
    host,
    model,
    events,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

function simulateInput(input: HTMLInputElement, value: string, caret = value.length) {
  input.value = value
  input.setSelectionRange(caret, caret)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

describe('Mobile NumberInput', () => {
  it('无 hover 时即有值展示清除按钮，点击后清除并派发事件', async () => {
    const { host, model, events, unmount } = mountNumberInput({ modelValue: 5 })

    try {
      const clear = host.querySelector('.um-number-input__clear') as HTMLElement
      expect(clear).not.toBeNull()
      expect(clear.classList.contains('is-hidden')).toBe(false)

      clear.click()
      await nextTick()

      expect(model.value).toBeUndefined()
      expect(host.querySelector('input')!.value).toBe('')
      expect(events).toEqual(['update:undefined', 'clear'])
      expect(host.querySelector('.um-number-input__clear')!.classList.contains('is-hidden')).toBe(
        true
      )
    } finally {
      unmount()
    }
  })

  it('外置步进按钮按上下限禁用并即时步进（含 multiple）', async () => {
    const { host, model, unmount } = mountNumberInput({
      modelValue: 8,
      multiple: 2,
      min: 4,
      max: 5,
      step: 1
    })

    try {
      const input = host.querySelector('input')!
      const [decreaseButton, increaseButton] = Array.from(
        host.querySelectorAll('.um-number-input__step button')
      ) as HTMLButtonElement[]

      expect(input.value).toBe('4')
      expect(decreaseButton!.disabled).toBe(true)
      expect(increaseButton!.disabled).toBe(false)

      increaseButton!.click()
      await nextTick()
      expect(input.value).toBe('5')
      expect(model.value).toBe(10)
      expect(increaseButton!.disabled).toBe(true)
      expect(decreaseButton!.disabled).toBe(false)

      increaseButton!.click()
      await nextTick()
      expect(model.value).toBe(10)

      decreaseButton!.click()
      await nextTick()
      expect(input.value).toBe('4')
      expect(model.value).toBe(8)
    } finally {
      unmount()
    }
  })

  it('步长大于 1 时保留滚动动画', () => {
    const { host, unmount } = mountNumberInput({ modelValue: 0, step: 5 })

    try {
      const input = host.querySelector('input')!
      const [, increaseButton] = Array.from(
        host.querySelectorAll('.um-number-input__step button')
      ) as HTMLButtonElement[]

      increaseButton!.click()
      expect(input.value).toBe('0')
    } finally {
      unmount()
    }
  })

  it('禁用时步进按钮禁用且点击不更新', async () => {
    const { host, model, unmount } = mountNumberInput({ modelValue: 1, step: 1, disabled: true })

    try {
      const input = host.querySelector('input')!
      const [decreaseButton, increaseButton] = Array.from(
        host.querySelectorAll('.um-number-input__step button')
      ) as HTMLButtonElement[]

      expect(input.value).toBe('1')
      expect(decreaseButton!.disabled).toBe(true)
      expect(increaseButton!.disabled).toBe(true)

      increaseButton!.click()
      await nextTick()
      expect(model.value).toBe(1)
      expect(input.value).toBe('1')
    } finally {
      unmount()
    }
  })

  it('聚焦修正精度，失焦回退非法文本', async () => {
    const { host, model, unmount } = mountNumberInput({ modelValue: 1.239, precision: 2 })

    try {
      const input = host.querySelector('input')!
      expect(input.value).toBe('1.24')

      input.focus()
      input.dispatchEvent(new FocusEvent('focus'))
      await nextTick()
      expect(model.value).toBe(1.24)

      simulateInput(input, 'abc')
      await nextTick()
      expect(input.value).toBe('abc')
      expect(model.value).toBe(1.24)

      input.blur()
      input.dispatchEvent(new FocusEvent('blur'))
      await nextTick()
      expect(input.value).toBe('1.24')
    } finally {
      unmount()
    }
  })

  it('货币格式输入实时格式化并同步模型', async () => {
    const { host, model, unmount } = mountNumberInput({ currency: true })

    try {
      const input = host.querySelector('input')!
      input.focus()
      input.dispatchEvent(new FocusEvent('focus'))
      await nextTick()

      simulateInput(input, '1234')
      expect([input.value, input.selectionStart, model.value]).toEqual(['1,234', 5, 1234])

      simulateInput(input, '¥ 1234.5.0')
      expect([input.value, input.selectionStart, model.value]).toEqual(['1,234.50', 8, 1234.5])
    } finally {
      unmount()
    }
  })

  it('readonly 展示带前后缀的格式化文本', () => {
    const { host, unmount } = mountNumberInput({
      modelValue: 1234.5,
      readonly: true,
      prefix: '¥',
      suffix: '元'
    })

    try {
      expect(host.querySelector('input')).toBeNull()
      expect(host.textContent?.trim()).toBe('¥1234.5元')
    } finally {
      unmount()
    }
  })
})
