import type { ColorType, ComponentProps, DeconstructValue } from '@veltra/utils'

/** 徽标锚定角落 */
export type BadgePosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'

/** 宿主形状：circular 用于圆形头像/按钮，锚点收进 14% 贴合圆弧 */
export type BadgeOverlap = 'rectangular' | 'circular'

/** 徽标位移微调 [x, y]，数字按 px 处理，字符串透传 CSS 长度 */
export type BadgeOffset = [number | string, number | string]

export interface BadgeProps extends ComponentProps {
  /** 显示值，数字或文本 */
  value?: number | string
  /** 语义色类别 */
  type?: ColorType
  /** 自定义背景色（任意合法 CSS 颜色值） */
  color?: string
  /** 是否隐藏徽标 */
  hidden?: boolean
  /** 最大值 {{max}}+ */
  max?: number
  /** 是否以小圆点形式展示 */
  dot?: boolean
  /** 徽标锚定角落，默认 'top-right' */
  position?: BadgePosition
  /** 徽标位移微调 [x, y]（正 x 向右、正 y 向下） */
  offset?: BadgeOffset
  /** 内嵌模式：角标收进宿主边角内，不向外探出，避免被 overflow: hidden 裁剪 */
  inset?: boolean
  /** 宿主形状，默认 'rectangular'；圆形头像/按钮传 'circular' 使角标贴合圆弧 */
  overlap?: BadgeOverlap
}

export interface BadgeEmits {
  (e: 'update:modelValue', value: string): void
}

export interface _BadgeExposed {}

/** 徽章组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type BadgeExposed = DeconstructValue<_BadgeExposed>
