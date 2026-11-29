import type { FormComponentProps } from '@veltra/utils'

export type SegmentItem = Record<string, any>

export interface SegmentBaseProps extends FormComponentProps {
  modelValue?: any
  items: SegmentItem[]
  /**
   * @default 'value'
   */
  valueKey?: string
  /**
   * @default 'label'
   */
  labelKey?: string
  /** 是否禁用整组 */
  disabled?: boolean
  disabledItem?: (item: SegmentItem) => boolean
  block?: boolean
}

export interface SegmentEmits {
  (e: 'update:modelValue', modelValue: any): void
  (e: 'change', item: SegmentItem): void
}
