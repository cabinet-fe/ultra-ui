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

describe('NumberInput', () => {
  it('keeps step controls visible while clear control is shown', async () => {
    const { host, unmount } = mountNumberInput({ modelValue: 1, step: 1, clearable: true })

    try {
      expect(host.querySelector('.u-number-input__step')).not.toBeNull()

      host.querySelector('.u-number-input')?.dispatchEvent(new MouseEvent('mouseenter'))
      await nextTick()

      expect(host.querySelector('.u-number-input__clear')).not.toBeNull()
      expect(host.querySelector('.u-number-input__step')).not.toBeNull()
    } finally {
      unmount()
    }
  })

  it('reserves clear control space before hover when clearable', () => {
    const { host, unmount } = mountNumberInput({ modelValue: 1, clearable: true })

    try {
      expect(host.querySelector('.u-number-input__clear')).not.toBeNull()
    } finally {
      unmount()
    }
  })

  it('updates the input value immediately without animation when step is 1', async () => {
    const { host, unmount } = mountNumberInput({ modelValue: 1, step: 1 })

    try {
      const input = host.querySelector('input')!
      const [upIcon, downIcon] = Array.from(
        host.querySelectorAll('.u-number-input__step .u-icon')
      ) as HTMLElement[]

      upIcon!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await nextTick()
      expect(input.value).toBe('2')

      downIcon!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await nextTick()
      expect(input.value).toBe('1')
    } finally {
      unmount()
    }
  })

  it('keeps the rolling animation when step is greater than 1', () => {
    const { host, unmount } = mountNumberInput({ modelValue: 0, step: 5 })

    try {
      const input = host.querySelector('input')!
      const [upIcon] = Array.from(
        host.querySelectorAll('.u-number-input__step .u-icon')
      ) as HTMLElement[]

      upIcon!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      // 动画通过 requestAnimationFrame 逐帧更新, 同步阶段不应直接跳到目标值
      expect(input.value).toBe('0')
    } finally {
      unmount()
    }
  })

  it('formats currency in real time and preserves caret', async () => {
    const { host, model, unmount } = mountNumberInput({ currency: true })

    try {
      const input = host.querySelector('input')!
      input.focus()
      input.dispatchEvent(new FocusEvent('focus'))
      await nextTick()

      // 末尾输入跨越千分位
      simulateInput(input, '1234')
      expect([input.value, input.selectionStart, model.value]).toEqual(['1,234', 5, 1234])

      // 中间插入（逗号后输入 9 -> 光标落在 9 后、逗号前）
      simulateInput(input, '1,9234', 3)
      expect([input.value, input.selectionStart, model.value]).toEqual(['19,234', 2, 19234])

      // 中间删除导致逗号消失
      simulateInput(input, '1,24', 3)
      expect([input.value, input.selectionStart, model.value]).toEqual(['124', 2, 124])

      // 负号与小数
      simulateInput(input, '-1234.50', 8)
      expect([input.value, input.selectionStart, model.value]).toEqual(['-1,234.50', 9, -1234.5])

      // formatted 未变时（非法字符、删逗号）仍同步修正 DOM 与光标
      simulateInput(input, '-1,2a34.50', 5)
      expect([input.value, input.selectionStart, model.value]).toEqual(['-1,234.50', 4, -1234.5])
      simulateInput(input, '-1234.50', 2)
      expect([input.value, input.selectionStart, model.value]).toEqual(['-1,234.50', 2, -1234.5])

      // 粘贴含货币符号与重复小数点
      simulateInput(input, '¥ 1234.5.0')
      expect([input.value, input.selectionStart, model.value]).toEqual(['1,234.50', 8, 1234.5])
    } finally {
      unmount()
    }
  })

  it('keeps non-currency input unformatted while focused', async () => {
    const { host, unmount } = mountNumberInput({})

    try {
      const input = host.querySelector('input')!
      input.focus()
      input.dispatchEvent(new FocusEvent('focus'))
      await nextTick()

      simulateInput(input, '123456')
      expect(input.value).toBe('123456')
    } finally {
      unmount()
    }
  })

  it('displays zero and negative decimals', () => {
    const zero = mountNumberInput({ modelValue: 0 })
    const negative = mountNumberInput({ modelValue: -3.5 })

    try {
      expect(zero.host.querySelector('input')!.value).toBe('0')
      expect(negative.host.querySelector('input')!.value).toBe('-3.5')
    } finally {
      zero.unmount()
      negative.unmount()
    }
  })

  it('corrects precision on focus and formats display on blur', async () => {
    const { host, model, unmount } = mountNumberInput({ modelValue: 1.239, precision: 2 })

    try {
      const input = host.querySelector('input')!
      expect(input.value).toBe('1.24')

      input.focus()
      input.dispatchEvent(new FocusEvent('focus'))
      await nextTick()
      expect(model.value).toBe(1.24)

      simulateInput(input, '2')
      await nextTick()
      expect(input.value).toBe('2')

      input.blur()
      input.dispatchEvent(new FocusEvent('blur'))
      await nextTick()
      expect(input.value).toBe('2.00')
    } finally {
      unmount()
    }
  })

  it('falls back to the model value when blurring illegal text', async () => {
    const { host, model, unmount } = mountNumberInput({ modelValue: 5 })

    try {
      const input = host.querySelector('input')!
      input.focus()
      input.dispatchEvent(new FocusEvent('focus'))
      await nextTick()

      simulateInput(input, 'abc')
      await nextTick()
      expect(input.value).toBe('abc')
      expect(model.value).toBe(5)

      input.blur()
      input.dispatchEvent(new FocusEvent('blur'))
      await nextTick()
      expect(input.value).toBe('5')
    } finally {
      unmount()
    }
  })

  it('clears only after hover and emits update before clear', async () => {
    const { host, model, events, unmount } = mountNumberInput({ modelValue: 5, clearable: true })

    try {
      expect(host.querySelector('.u-number-input__clear')!.classList.contains('is-hidden')).toBe(
        true
      )

      host.querySelector('.u-number-input')?.dispatchEvent(new MouseEvent('mouseenter'))
      await nextTick()

      const clear = host.querySelector('.u-number-input__clear')!
      expect(clear.classList.contains('is-hidden')).toBe(false)

      clear.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await nextTick()

      expect(host.querySelector('input')!.value).toBe('')
      expect(model.value).toBeUndefined()
      expect(events).toEqual(['update:undefined', 'clear'])
    } finally {
      unmount()
    }
  })

  it('steps with multiple within min/max and disables unavailable direction', async () => {
    const { host, model, unmount } = mountNumberInput({
      modelValue: 8,
      multiple: 2,
      min: 4,
      max: 5,
      step: 1
    })

    try {
      const input = host.querySelector('input')!
      const [upIcon, downIcon] = Array.from(
        host.querySelectorAll('.u-number-input__step .u-icon')
      ) as HTMLElement[]

      expect(input.value).toBe('4')
      expect(upIcon!.classList.contains('is-disabled')).toBe(false)
      expect(downIcon!.classList.contains('is-disabled')).toBe(true)

      upIcon!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await nextTick()
      expect(input.value).toBe('5')
      expect(model.value).toBe(10)
      expect(upIcon!.classList.contains('is-disabled')).toBe(true)

      upIcon!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await nextTick()
      expect(model.value).toBe(10)

      downIcon!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await nextTick()
      expect(input.value).toBe('4')
      expect(model.value).toBe(8)
    } finally {
      unmount()
    }
  })

  it('blocks step actions when disabled', async () => {
    const { host, model, unmount } = mountNumberInput({ modelValue: 1, step: 1, disabled: true })

    try {
      const input = host.querySelector('input')!
      const [upIcon, downIcon] = Array.from(
        host.querySelectorAll('.u-number-input__step .u-icon')
      ) as HTMLElement[]

      expect(input.value).toBe('1')
      expect(upIcon!.classList.contains('is-disabled')).toBe(true)
      expect(downIcon!.classList.contains('is-disabled')).toBe(true)

      upIcon!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await nextTick()
      expect(model.value).toBe(1)
      expect(input.value).toBe('1')
    } finally {
      unmount()
    }
  })
})
