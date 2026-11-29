import type { FormComponentProps } from '@veltra/utils'

export interface CheckboxBaseProps extends FormComponentProps {
  indeterminate?: boolean
  modelValue?: boolean
}

export interface CheckboxBaseEmits {
  (name: 'update:modelValue', checked: boolean): void
  (name: 'change', checked: boolean, e: MouseEvent): void
}
