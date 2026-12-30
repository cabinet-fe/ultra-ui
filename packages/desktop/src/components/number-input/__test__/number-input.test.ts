// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick, ref } from 'vue'

import UNumberInput from '../number-input.vue'

function mountNumberInput(props: Record<string, unknown>) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const model = ref(props.modelValue as number | undefined)
  const app = createApp({
    render() {
      return h(UNumberInput, {
        ...props,
        modelValue: model.value,
        'onUpdate:modelValue': (value: number | undefined) => {
          model.value = value
        }
      })
    }
  })

  app.mount(host)

  return {
    host,
    model,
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
})
