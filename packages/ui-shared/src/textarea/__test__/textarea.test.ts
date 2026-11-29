import { describe, expect, it } from 'vite-plus/test'
import { effectScope, nextTick, ref } from 'vue'

import type { TextareaBaseEmits } from '../types'
import { calcTextareaHeight, clampTextLength, textCount, useTextarea } from '../use-textarea'

function setupTextarea(props: { maxlength?: number; autosize?: boolean } = {}, value = '') {
  const scope = effectScope()
  const model = ref<string | undefined>(value)
  const textarea = ref<HTMLTextAreaElement | null>(null)
  const events: unknown[][] = []
  const emit = ((event: string, ...args: unknown[]) => {
    events.push([event, ...args])
  }) as TextareaBaseEmits
  const api = scope.run(() => useTextarea({ props, emit, model, textarea }))!

  return { scope, model, textarea, events, api }
}

describe('textarea', () => {
  it('按 maxlength 截断，未传 maxlength 时原样保留', () => {
    expect(clampTextLength('abcdef', 4)).toBe('abcd')
    expect(clampTextLength('ab', undefined)).toBe('ab')
    expect(clampTextLength('ab', 0)).toBe('')
    expect(textCount(undefined)).toBe(0)
    expect(textCount('ab')).toBe(2)
  })

  it('输入超限时向外抛出截断值，清空与 change 各走一次', () => {
    const { model, events, api, scope } = setupTextarea({ maxlength: 3 }, 'ab')

    try {
      expect(api.count.value).toBe(2)
      api.handleInput({ target: { value: 'abcd' } } as Event)
      expect(events).toEqual([['update:modelValue', 'abc']])

      api.handleChange({ target: { value: 'ab' } } as Event)
      api.handleClear()
      expect(model.value).toBe('')
      expect(api.count.value).toBe(0)
      expect(events).toEqual([['update:modelValue', 'abc'], ['change', 'ab'], ['clear']])
    } finally {
      scope.stop()
    }
  })

  it('autosize 时把高度设为 scrollHeight，关闭时不改', async () => {
    const el = { style: {}, scrollHeight: 42 } as HTMLTextAreaElement
    calcTextareaHeight(el)
    expect(el.style.height).toBe('auto')
    await nextTick()
    expect(el.style.height).toBe('42px')
    expect(el.style.overflow).toBe('hidden')

    const off = setupTextarea({ autosize: false })
    const idle = { style: {}, scrollHeight: 10 } as HTMLTextAreaElement
    off.textarea.value = idle
    await nextTick()
    expect(idle.style.height).toBeUndefined()
    off.scope.stop()

    const on = setupTextarea({ autosize: true })
    const growing = { style: {}, scrollHeight: 64 } as HTMLTextAreaElement
    on.textarea.value = growing
    await nextTick()
    await nextTick()
    expect(growing.style.height).toBe('64px')
    on.scope.stop()
  })
})
