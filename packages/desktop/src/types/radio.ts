import type { RadioBaseEmits, RadioBaseProps } from '@veltra/ui-shared/radio/types.ts'
import type { DeconstructValue } from '@veltra/utils'

export interface RadioProps extends RadioBaseProps {}

export interface RadioEmits extends RadioBaseEmits {}

export interface _RadioExposed {
  change: (isChecked: boolean) => void
}

/** 单选框组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type RadioExposed = DeconstructValue<_RadioExposed>
