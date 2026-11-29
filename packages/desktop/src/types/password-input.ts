import type {
  PasswordInputBaseEmits,
  PasswordInputBaseExposed,
  PasswordInputBaseProps,
  _PasswordInputBaseExposed
} from '@veltra/ui-shared/password-input/types.ts'

export interface PasswordInputProps extends PasswordInputBaseProps {}

export interface PasswordInputEmits extends PasswordInputBaseEmits {}

export interface _PasswordInputExposed extends _PasswordInputBaseExposed {}

/** 密码输入组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type PasswordInputExposed = PasswordInputBaseExposed
