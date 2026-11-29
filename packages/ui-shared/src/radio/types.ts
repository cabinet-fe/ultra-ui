import type { FormComponentProps } from '@veltra/utils'

export interface RadioBaseProps extends FormComponentProps {
  value?: any
  label?: string
  disabled?: boolean
  modelValue?: any
}

export interface RadioBaseEmits {
  (e: 'update:modelValue', value: any): void
}
