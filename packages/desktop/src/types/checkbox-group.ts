import type { FormComponentProps } from '@veltra/utils'

export interface CheckboxGroupProps extends FormComponentProps {
  modelValue?: Array<any>
  items: Array<Record<string, any>>
  labelKey?: string
  valueKey?: string
  block?: boolean
  /**
   * 只读态最多展示的标签数
   * @description 未设置时展示全部；超出部分折叠为 `+N`，悬停 `+N` 气泡查看全部标签
   */
  readonlyVisibilityLimit?: number
}

export interface CheckboxGroupEmits {
  (e: 'update:modelValue', value: Array<any>): void
}

export interface CheckboxGroupExposed {}
