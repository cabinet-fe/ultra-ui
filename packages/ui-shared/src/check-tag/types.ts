export interface CheckTagBaseProps {
  modelValue?: boolean
  checked?: boolean
}

export interface CheckTagBaseEmits {
  (e: 'update:modelValue', value: boolean): void
}
