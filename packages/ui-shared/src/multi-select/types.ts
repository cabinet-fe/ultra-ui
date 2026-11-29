import type { FormComponentProps } from '@veltra/utils'
import type { CSSProperties } from 'vue'

/**
 * multi-select 两端共用的公开属性。
 * 仅一端存在的交互属性留在该端 `extends` 上。
 */
export interface MultiSelectBaseProps extends FormComponentProps {
  modelValue?: Array<any>
  options?:
    | Record<string, any>[]
    | ((qs: string) => Promise<Record<string, any>[]> | Record<string, any>[])
  valueKey?: string
  /**
   * 标签字段
   * @default 'label'
   */
  labelKey?: string
  clearable?: boolean
  placeholder?: string
  filterable?: boolean
  visibilityLimit?: number
  max?: number
  contentStyle?: CSSProperties | string
  contentClass?: unknown
  creatable?: boolean
}

export interface MultiSelectBaseEmits {
  (e: 'update:modelValue', value: Array<any>): void
  (e: 'change', options: Record<string, any>[]): void
}
