// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick, ref } from 'vue'

import UPasswordInput from '../password-input.vue'

function mountPasswordInput(props: Record<string, unknown>) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const model = ref(props.modelValue as string | undefined)
  const app = createApp({
    render() {
      return h(UPasswordInput, {
        ...props,
        modelValue: model.value,
        'onUpdate:modelValue': (value: string | undefined) => {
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

/** 模拟密码管理器填充：把整值写进原生 input 后派发 input 事件 */
function fillLikePasswordManager(input: HTMLInputElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

function nativeInput(host: HTMLElement) {
  return host.querySelector('.u-input__native') as HTMLInputElement
}

describe('PasswordInput', () => {
  it('keeps visibility toggle while clear control is shown on hover', async () => {
    const { host, unmount } = mountPasswordInput({ modelValue: 'secret', clearable: true })

    try {
      expect(host.querySelector('.u-password-input__visibility-toggle')).not.toBeNull()

      host.querySelector('.u-password-input')?.dispatchEvent(new MouseEvent('mouseenter'))
      await nextTick()

      expect(host.querySelector('.u-password-input__clear')).not.toBeNull()
      expect(host.querySelector('.u-password-input__visibility-toggle')).not.toBeNull()
    } finally {
      unmount()
    }
  })

  it('renders a native password input that password managers can recognise', () => {
    const { host, unmount } = mountPasswordInput({ modelValue: 'secret' })

    try {
      // 原生 input 里就是真实密码，遮蔽交给浏览器
      expect(nativeInput(host).type).toBe('password')
      expect(nativeInput(host).value).toBe('secret')
      expect(nativeInput(host).getAttribute('autocomplete')).toBe('current-password')
    } finally {
      unmount()
    }
  })

  it.each(['new-password', 'off'] as const)(
    'passes autocomplete %s to the native input',
    (autocomplete) => {
      const { host, unmount } = mountPasswordInput({ autocomplete })

      try {
        expect(nativeInput(host).getAttribute('autocomplete')).toBe(autocomplete)
      } finally {
        unmount()
      }
    }
  )

  it('toggles password visibility by switching the native type', async () => {
    const { host, unmount } = mountPasswordInput({ modelValue: 'secret' })

    try {
      const toggle = () =>
        host
          .querySelector('.u-password-input__visibility-toggle')
          ?.dispatchEvent(new MouseEvent('click', { bubbles: true }))

      toggle()
      await nextTick()
      expect(nativeInput(host).type).toBe('text')

      toggle()
      await nextTick()
      expect(nativeInput(host).type).toBe('password')
    } finally {
      unmount()
    }
  })

  it('takes over the whole value when a password manager fills it', async () => {
    const { host, model, unmount } = mountPasswordInput({ modelValue: 'typed' })

    try {
      fillLikePasswordManager(nativeInput(host), 'filled-by-manager')
      await nextTick()

      expect(model.value).toBe('filled-by-manager')
    } finally {
      unmount()
    }
  })

  it('masks the value in readonly', () => {
    const { host, unmount } = mountPasswordInput({ modelValue: 'secret', readonly: true })

    try {
      expect(host.querySelector('input')).toBeNull()
      expect(host.textContent).toContain('●●●●●●')
      expect(host.textContent).not.toContain('secret')
    } finally {
      unmount()
    }
  })
})
