import { describe, expect, it } from 'vite-plus/test'
import { effectScope, nextTick, ref } from 'vue'

import {
  PASSWORD_MASK,
  commitPasswordEdit,
  passwordDisplayText,
  passwordInputBindings,
  usePasswordInput
} from '../use-password-input'

function target(value: string, selectionStart: number) {
  return { value, selectionStart, selectionEnd: selectionStart } as HTMLInputElement
}

describe('password-input', () => {
  it('明文返回原值，密文按长度铺掩码', () => {
    expect(passwordDisplayText(undefined, true)).toBeUndefined()
    expect(passwordDisplayText('secret', true)).toBe('secret')
    expect(passwordDisplayText(undefined, false)).toBe('')
    expect(passwordDisplayText('secret', false)).toBe(PASSWORD_MASK.repeat(6))
  })

  it('在掩码串中插入、删除，并在下一拍恢复光标', async () => {
    const inserted = target(`${PASSWORD_MASK.repeat(6)}X`, 7)
    let value = 'secret'
    commitPasswordEdit(value, { target: inserted } as Event, (next) => {
      value = next
    })
    expect(value).toBe('secretX')
    await nextTick()
    expect(inserted.selectionStart).toBe(7)
    expect(inserted.selectionEnd).toBe(7)

    const deleted = target(PASSWORD_MASK.repeat(5), 5)
    commitPasswordEdit('secret', { target: deleted } as Event, (next) => {
      value = next
    })
    expect(value).toBe('secre')

    const first = target('a', 1)
    commitPasswordEdit('', { target: first } as Event, (next) => {
      value = next
    })
    expect(value).toBe('a')

    const cleared = target('', 0)
    commitPasswordEdit('secret', { target: cleared } as Event, (next) => {
      value = next
    })
    expect(value).toBe('')
  })

  it('绑定只挑 disabled、placeholder、size', () => {
    expect(
      passwordInputBindings({
        disabled: true,
        placeholder: '请输入密码',
        size: 'small',
        clearable: true,
        prefix: 'no'
      })
    ).toEqual({ disabled: true, placeholder: '请输入密码', size: 'small' })
  })

  it('清除跟随交互态，切换可见性后展示原文', () => {
    const scope = effectScope()
    const model = ref<string | undefined>('secret')
    const engaged = ref(false)

    try {
      const api = scope.run(() =>
        usePasswordInput({
          props: { clearable: true },
          model,
          disabled: false,
          clearEngaged: engaged
        })
      )!

      expect(api.passwordText.value).toBe(PASSWORD_MASK.repeat(6))
      expect(api.showClear.value).toBe(false)
      engaged.value = true
      expect(api.showClear.value).toBe(true)

      api.toggleVisible()
      expect(api.pwdVisible.value).toBe(true)
      expect(api.passwordText.value).toBe('secret')

      api.handleClear()
      expect(model.value).toBe('')
      expect(api.passwordText.value).toBe('')
    } finally {
      scope.stop()
    }
  })
})
