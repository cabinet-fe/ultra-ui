import type { DeconstructValue } from '@veltra/utils'

export interface EmptyBaseProps {
  /** 图标大小, 默认48 */
  size?: number

  text?: string
}

export interface EmptyEmits {}

export interface _EmptyExposed {}

/** 空内容组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type EmptyExposed = DeconstructValue<_EmptyExposed>
