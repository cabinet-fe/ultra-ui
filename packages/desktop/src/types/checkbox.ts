import type { CheckboxBaseEmits, CheckboxBaseProps } from '@veltra/ui-shared/checkbox/types.ts'
import type { ColorType, FormComponentProps } from '@veltra/utils'

export interface CheckboxProps extends CheckboxBaseProps {}

export interface CheckboxButtonProps extends FormComponentProps {
  modelValue?: boolean
  round?: boolean
  type?: ColorType
}

export interface CheckboxEmits extends CheckboxBaseEmits {}

export interface CheckboxButtonEmits {
  (name: 'update:modelValue', checked: boolean): void
  (name: 'change', checked: boolean): void
}

export interface CheckboxExposed {}
