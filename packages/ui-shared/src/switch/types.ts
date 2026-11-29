import type { FormComponentProps } from '@veltra/utils'

export interface SwitchBaseProps extends FormComponentProps {
  modelValue?: boolean
  activeText?: string
  inactiveText?: string
}

export interface SwitchEmits {
  (e: 'update:modelValue', value: boolean): void
  (e: 'change', value: boolean): void
}
