import type { DeconstructValue } from '@veltra/utils'

import type { InputProps } from './input'

/** 密码输入组件属性（API 与 @veltra/desktop UPasswordInput 对齐；明文切换按钮 44px 触控热区为移动端形态）：原生 type 由组件自管，autocomplete 收窄为密码场景取值 */
export interface PasswordInputProps extends Omit<InputProps, 'type' | 'autocomplete'> {
  modelValue?: string
  /**
   * 原生 autocomplete
   * @description 默认 'current-password'（登录）；注册 / 改密传 'new-password'；非登录凭据（如密钥）传 'off'，避免密码管理器误填
   */
  autocomplete?: 'current-password' | 'new-password' | 'off'
}

export interface PasswordInputEmits {
  (e: 'update:modelValue', value: string): void
  (e: 'change', value: string): void
}

export interface _PasswordInputExposed {}

/** 组件外部使用, 引用的值会被自动解构 */
export type PasswordInputExposed = DeconstructValue<_PasswordInputExposed>
