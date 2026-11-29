import type { FormComponentProps } from '@veltra/utils'

export interface CheckboxGroupBaseProps extends FormComponentProps {
  modelValue?: Array<any>
  items: Array<Record<string, any>>
  labelKey?: string
  valueKey?: string
}

export interface CheckboxGroupBaseEmits {
  (e: 'update:modelValue', value: Array<any>): void
}
