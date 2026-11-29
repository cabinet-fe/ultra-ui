import { setStyles } from '@veltra/utils'
import { computed, nextTick, watch } from 'vue'

import type { TextareaBaseEmits, TextareaBaseProps } from './types'

export function textCount(value: string | undefined): number {
  return value?.length ?? 0
}

/** maxlength 未传时不截断（与 `value.length > undefined` 相同） */
export function clampTextLength(value: string, maxlength: number | undefined): string {
  if (maxlength !== undefined && value.length > maxlength) return value.slice(0, maxlength)
  return value
}

export function calcTextareaHeight(el: HTMLTextAreaElement): void {
  setStyles(el, { height: 'auto' })
  nextTick(() => {
    const { scrollHeight } = el

    setStyles(el, { overflow: 'hidden', height: scrollHeight + 'px' })
  })
}

export function useTextarea(options: {
  props: TextareaBaseProps
  emit: TextareaBaseEmits
  model: { value: string | undefined }
  textarea: { value: HTMLTextAreaElement | null | undefined }
}) {
  const { props, emit, model, textarea } = options

  const count = computed(() => textCount(model.value))

  function handleInput(e: Event) {
    const value = (e.target as HTMLTextAreaElement).value
    emit('update:modelValue', clampTextLength(value, props.maxlength))
  }

  function handleClear() {
    model.value = ''
    emit('clear')
  }

  function handleChange(e: Event) {
    emit('change', (e.target as HTMLTextAreaElement).value)
  }

  watch(
    [() => model.value, () => textarea.value],
    ([, el]) => {
      if (!el) return
      if (!props.autosize) return
      calcTextareaHeight(el)
    },
    { immediate: true }
  )

  return { count, handleInput, handleClear, handleChange }
}
