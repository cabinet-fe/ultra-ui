import type {
  RadioGroupBaseEmits,
  RadioGroupBaseProps
} from '@veltra/ui-shared/radio-group/types.ts'
import type { DeconstructValue } from '@veltra/utils'

export interface RadioGroupProps extends RadioGroupBaseProps {
  block?: boolean
}

export interface RadioGroupEmits extends RadioGroupBaseEmits {}

export interface _RadioGroupExposed {}

/** 单选框默认父组件组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type RadioGroupExposed = DeconstructValue<_RadioGroupExposed>
