import type { FormComponentProps } from '@veltra/utils'

export interface RadioGroupBaseProps extends FormComponentProps {
  modelValue?: any
  items: Record<string, any>[]
  /**
   * @default 'value'
   */
  valueKey?: string
  /**
   * @default 'label'
   */
  labelKey?: string
  disabled?: boolean
  disabledItem?: (item: Record<string, any>) => boolean
}

export interface RadioGroupBaseEmits {
  (e: 'update:modelValue', modelValue: any): void
  (e: 'change', item: Record<string, any>): void
}
