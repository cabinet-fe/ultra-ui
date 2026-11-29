import type { DeconstructValue } from '@veltra/utils'

import type { InputBaseProps } from '../input/types'

/** 密码专属字段只放这里，不进入 Input Base */
export interface PasswordInputBaseProps extends InputBaseProps {
  modelValue?: string
}

export interface PasswordInputBaseEmits {
  (e: 'update:modelValue', value: string): void
}

export interface _PasswordInputBaseExposed {}

/** 密码输入组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type PasswordInputBaseExposed = DeconstructValue<_PasswordInputBaseExposed>
