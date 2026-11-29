import type { BEMFactory } from '@veltra/utils'
import { computed, getCurrentInstance, nextTick, toValue, type MaybeRefOrGetter } from 'vue'

import type { InputBaseEmits, InputBaseProps } from './types'

export function isPatternMatch(value: string, pattern?: RegExp): boolean {
  return pattern?.test(value) ?? true
}

export function isClearVisible(options: {
  clearable?: boolean
  disabled?: boolean
  value?: string
  engaged: boolean
}): boolean {
  return !!options.clearable && !options.disabled && !!options.value && options.engaged
}

export function formatInputReadonly(
  value: string | undefined,
  prefix?: string,
  suffix?: string
): string {
  if (!value) return ''
  return `${prefix ?? ''}${value}${suffix ?? ''}`
}

export function useInput<Prefix extends '' | `${string}-`>(options: {
  props: InputBaseProps
  model: { value: string | undefined }
  emit: InputBaseEmits
  bem: BEMFactory<Prefix>
  size: MaybeRefOrGetter<string>
  disabled: MaybeRefOrGetter<boolean>
  readonly: MaybeRefOrGetter<boolean>
  focus: MaybeRefOrGetter<boolean>
  /** 桌面端为 hover，移动端恒为 true（无 hover） */
  clearEngaged: MaybeRefOrGetter<boolean>
}) {
  const { props, model, emit, bem } = options
  const inst = getCurrentInstance()
  const cls = bem('input')

  let isComposing = false

  function handleCompositionStart() {
    isComposing = true
  }

  function handleCompositionEnd(e: Event) {
    isComposing = false
    handleInput(e)
  }

  function handleInput(e: Event) {
    if (isComposing) return

    const inputVal = (e.target as HTMLInputElement).value
    emit('native:input', e)

    if (!isPatternMatch(inputVal, props.pattern)) return
    model.value = inputVal
  }

  function handlePrefixClick() {
    emit('prefix:click', model.value)
  }

  function handleSuffixClick() {
    emit('suffix:click', model.value)
  }

  function clearModelValue() {
    model.value = ''
    emit('clear')
  }

  const showClear = computed(() =>
    isClearVisible({
      clearable: props.clearable,
      disabled: toValue(options.disabled),
      value: model.value,
      engaged: toValue(options.clearEngaged)
    })
  )

  const hasSuffixContent = computed(() => !!inst?.slots.suffix || !!props.suffix)

  const hasSuffix = computed(() => hasSuffixContent.value || showClear.value)

  function handleChange(e: Event) {
    const target = e.target as HTMLInputElement

    if (isPatternMatch(target.value, props.pattern)) {
      emit('change', target.value)
      return
    }

    nextTick(() => {
      target.value = model.value ?? ''
    })
  }

  const inputClass = computed(() => [
    cls.b,
    cls.m(toValue(options.size)),
    bem.is('disabled', toValue(options.disabled)),
    bem.is('readonly', toValue(options.readonly)),
    bem.is('focus', toValue(options.focus))
  ])

  const prefixClass = [
    cls.e('prefix'),
    bem.is('clickable', !!inst?.vnode.props?.['onPrefix:click'])
  ]

  const suffixClass = [
    cls.e('suffix'),
    bem.is('clickable', !!inst?.vnode.props?.['onSuffix:click'])
  ]

  const generateModel = computed(() => formatInputReadonly(model.value, props.prefix, props.suffix))

  return {
    cls,
    inputClass,
    prefixClass,
    suffixClass,
    showClear,
    hasSuffix,
    generateModel,
    handleCompositionStart,
    handleCompositionEnd,
    handleInput,
    handlePrefixClick,
    handleSuffixClick,
    clearModelValue,
    handleChange
  }
}
