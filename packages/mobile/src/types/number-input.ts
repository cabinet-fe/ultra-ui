import type {
  NumberInputBaseEmits,
  NumberInputBaseExposed,
  NumberInputBaseProps
} from '@veltra/ui-shared/number-input/types'

import type { InputProps } from './input'

/** 数字输入组件属性（字段与 desktop 一致；步进按钮外置右侧、44px 触控热区为移动端形态） */
export interface NumberInputProps extends Omit<InputProps, 'modelValue'>, NumberInputBaseProps {}

export interface NumberInputEmits extends NumberInputBaseEmits {}

export interface NumberInputExposed extends NumberInputBaseExposed {}
