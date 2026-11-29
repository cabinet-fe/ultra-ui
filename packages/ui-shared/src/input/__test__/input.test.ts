import { makeBEM } from '@veltra/utils'
import { describe, expect, it } from 'vite-plus/test'
import { effectScope, nextTick, ref } from 'vue'

import type { InputBaseEmits } from '../types'
import { isClearVisible, isPatternMatch, useInput } from '../use-input'

function inputTarget(value: string) {
  return { value } as HTMLInputElement
}

function setupInput(
  props: {
    pattern?: RegExp
    clearable?: boolean
    prefix?: string
    suffix?: string
    value?: string
  } = {}
) {
  const scope = effectScope()
  const model = ref<string | undefined>(props.value)
  const events: unknown[][] = []
  const emit = ((event: string, ...args: unknown[]) => {
    events.push([event, ...args])
  }) as InputBaseEmits
  const focus = ref(false)
  const engaged = ref(false)
  const disabled = ref(false)
  const api = scope.run(() =>
    useInput({
      props,
      model,
      emit,
      bem: makeBEM('u-'),
      size: 'default',
      disabled,
      readonly: false,
      focus,
      clearEngaged: engaged
    })
  )!

  return { scope, model, events, api, focus, engaged, disabled }
}

describe('input', () => {
  it('pattern 不匹配时不写入，组合输入期间忽略，结束后再取值', () => {
    expect(isPatternMatch('12', /^\d+$/)).toBe(true)
    expect(isPatternMatch('a', /^\d+$/)).toBe(false)
    expect(isPatternMatch('x', undefined)).toBe(true)

    const { model, events, api, scope } = setupInput({ pattern: /^\d*$/, value: '' })

    try {
      api.handleInput({ target: inputTarget('a') } as Event)
      expect(model.value).toBe('')
      expect(events).toEqual([['native:input', expect.any(Object)]])

      events.length = 0
      api.handleCompositionStart()
      api.handleInput({ target: inputTarget('1') } as Event)
      expect(model.value).toBe('')
      expect(events).toEqual([])

      api.handleCompositionEnd({ target: inputTarget('1') } as Event)
      expect(model.value).toBe('1')
      expect(events[0]?.[0]).toBe('native:input')
    } finally {
      scope.stop()
    }
  })

  it('change 非法时回滚原生值，合法时抛出 change', async () => {
    const { model, events, api, scope } = setupInput({ pattern: /^\d*$/, value: '1' })

    try {
      const invalid = inputTarget('a')
      api.handleChange({ target: invalid } as Event)
      expect(events).toEqual([])
      await nextTick()
      expect(invalid.value).toBe('1')

      const valid = inputTarget('2')
      api.handleChange({ target: valid } as Event)
      expect(events).toEqual([['change', '2']])
    } finally {
      scope.stop()
    }
  })

  it('清空、前后缀点击与只读展示', () => {
    const { model, events, api, scope } = setupInput({
      value: '8',
      prefix: '¥',
      suffix: '元',
      clearable: true
    })

    try {
      expect(api.generateModel.value).toBe('¥8元')
      api.handlePrefixClick()
      api.handleSuffixClick()
      api.clearModelValue()
      expect(model.value).toBe('')
      expect(api.generateModel.value).toBe('')
      expect(events).toEqual([['prefix:click', '8'], ['suffix:click', '8'], ['clear']])
    } finally {
      scope.stop()
    }
  })

  it('清除按钮只在有值且处于交互态时出现，后缀区跟随它或 suffix', () => {
    expect(isClearVisible({ clearable: true, disabled: false, value: 'a', engaged: false })).toBe(
      false
    )
    expect(isClearVisible({ clearable: true, disabled: true, value: 'a', engaged: true })).toBe(
      false
    )

    const { api, engaged, scope } = setupInput({ value: 'a', clearable: true })

    try {
      expect(api.showClear.value).toBe(false)
      expect(api.hasSuffix.value).toBe(false)
      engaged.value = true
      expect(api.showClear.value).toBe(true)
      expect(api.hasSuffix.value).toBe(true)
    } finally {
      scope.stop()
    }
  })

  it('根类名带尺寸、禁用与焦点修饰', () => {
    const { api, focus, disabled, scope } = setupInput({ value: '' })

    try {
      expect(api.inputClass.value).toContain('u-input')
      expect(api.inputClass.value).toContain('u-input--default')
      expect(api.inputClass.value).not.toContain('is-focus')
      focus.value = true
      disabled.value = true
      expect(api.inputClass.value).toContain('is-focus')
      expect(api.inputClass.value).toContain('is-disabled')
    } finally {
      scope.stop()
    }
  })
})
