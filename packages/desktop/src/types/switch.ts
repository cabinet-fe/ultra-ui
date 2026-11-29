import type { SwitchBaseProps } from '@veltra/ui-shared/switch/types.ts'
import type { DeconstructValue } from '@veltra/utils'

export type { SwitchEmits } from '@veltra/ui-shared/switch/types.ts'

export interface SwitchProps extends SwitchBaseProps {}

export interface _SwitchExposed {}

/** 开关组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type SwitchExposed = DeconstructValue<_SwitchExposed>
