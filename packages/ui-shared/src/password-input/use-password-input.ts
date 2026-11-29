import { computed, nextTick, shallowRef, toValue, type MaybeRefOrGetter } from 'vue'

import { isClearVisible } from '../input/use-input'
import type { PasswordInputBaseProps } from './types'

export const PASSWORD_MASK = '●'

export function passwordDisplayText(
  value: string | undefined,
  visible: boolean
): string | undefined {
  if (visible) return value
  return value ? PASSWORD_MASK.repeat(value.length) : ''
}

export function commitPasswordEdit(
  current: string | undefined,
  event: Event,
  assign: (value: string) => void
): void {
  const target = event.target as HTMLInputElement
  const val = target.value
  if (!val || !current) {
    assign(val)
    return
  }

  const pointIndex = target.selectionStart!
  let inputChar = pointIndex === 0 ? '' : val[pointIndex - 1]!
  if (inputChar === PASSWORD_MASK) inputChar = ''

  const rightLen = val.length - pointIndex
  // 光标左侧字符数：刚输入的字符不算进左侧，删除（掩码字符）时算光标前的全部
  const leftLen = inputChar === '' ? pointIndex : pointIndex - 1
  const leftVal = current.slice(0, leftLen)
  const rightVal = rightLen === 0 ? '' : current.slice(-rightLen)

  assign(leftVal + inputChar + rightVal)

  nextTick(() => {
    target.selectionStart = pointIndex
    target.selectionEnd = pointIndex
  })
}

export function passwordInputBindings(props: PasswordInputBaseProps) {
  return { disabled: props.disabled, placeholder: props.placeholder, size: props.size }
}

export function usePasswordInput(options: {
  props: PasswordInputBaseProps
  model: { value: string | undefined }
  disabled: MaybeRefOrGetter<boolean>
  /** 桌面端为 hover，移动端恒为 true */
  clearEngaged: MaybeRefOrGetter<boolean>
}) {
  const { props, model } = options
  const pwdVisible = shallowRef(false)

  const passwordText = computed(() => passwordDisplayText(model.value, pwdVisible.value))

  const showClear = computed(() =>
    isClearVisible({
      clearable: props.clearable,
      disabled: toValue(options.disabled),
      value: model.value,
      engaged: toValue(options.clearEngaged)
    })
  )

  const inputProps = computed(() => passwordInputBindings(props))

  function handleUpdatePwd(e: Event) {
    commitPasswordEdit(model.value, e, (value) => {
      model.value = value
    })
  }

  function handleClear() {
    model.value = ''
  }

  function toggleVisible() {
    pwdVisible.value = !pwdVisible.value
  }

  return {
    passwordText,
    showClear,
    pwdVisible,
    inputProps,
    handleUpdatePwd,
    handleClear,
    toggleVisible
  }
}
