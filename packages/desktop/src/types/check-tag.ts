import type { CheckTagBaseEmits, CheckTagBaseProps } from '@veltra/ui-shared/check-tag/types.ts'
import type { DeconstructValue } from '@veltra/utils'

export interface CheckTagProps extends CheckTagBaseProps {}

export interface CheckTagEmits extends CheckTagBaseEmits {}

export interface _CheckTagExposed {}

/** check-tag组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type CheckTagExposed = DeconstructValue<_CheckTagExposed>
