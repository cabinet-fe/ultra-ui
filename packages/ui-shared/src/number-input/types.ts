export interface NumberInputBaseProps {
  modelValue?: number
  currency?: boolean
  precision?: number
  minPrecision?: number
  maxPrecision?: number
  /** 步进, 指定为数字时开启累加按钮并将该值作为累加的步长, 为true则步长默认为1 */
  step?: boolean | number
  max?: number
  min?: number
  multiple?: number
}

export interface NumberInputBaseEmits {
  (event: 'update:modelValue', value?: number): void
  (event: 'change', value?: number): void
  (event: 'clear'): void
}

export interface NumberInputBaseExposed {}
