import type { DeconstructValue, FormComponentProps } from '@veltra/utils'

export interface SliderProps<T extends number | [number, number]> extends FormComponentProps {
  modelValue?: T
  /**
   * @default 0
   */
  min?: number
  /**
   * @default 100
   */
  max?: number
  /**
   * 步长
   * - 设置后滑块按步长吸附，并在轨道内显示对应圆点刻度
   */
  step?: number
  /**
   * 单值模式下按实际取值设置滑轨背景，支持 CSS 颜色和渐变。
   * 有步长时设置整条滑轨，最低档默认使用中性底色。
   * 无步长时设置已完成部分的颜色，剩余部分保留中性底色。
   */
  trackBackgrounds?: Record<number, string>
  range?: boolean
  vertical?: boolean
  /**
   * 无障碍取值描述（`aria-valuetext`），适用于档位映射文案等场景
   */
  valueText?: string | ((value: number) => string)
}

export interface SliderEmits<T extends number | [number, number]> {
  (e: 'update:modelValue', value: T): void
}

export interface _SliderExposed {}

/** 滑块组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type SliderExposed = DeconstructValue<_SliderExposed>
