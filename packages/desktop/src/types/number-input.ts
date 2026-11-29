import type {
  NumberInputBaseEmits,
  NumberInputBaseExposed,
  NumberInputBaseProps
} from '@veltra/ui-shared/number-input/types'

import type { InputProps } from './input'

export interface NumberInputProps extends Omit<InputProps, 'modelValue'>, NumberInputBaseProps {}

export interface NumberInputEmits extends NumberInputBaseEmits {}

export interface NumberInputExposed extends NumberInputBaseExposed {}
