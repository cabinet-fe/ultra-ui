import type { ComponentProps, DeconstructValue } from '@veltra/utils'

export interface CardProps extends ComponentProps {
  width?: string | number

  /** 融合样式，卡片不再有阴影 */
  integrate?: boolean

  /** 悬停时沿卡片外缘扫过一圈流光，随后停在静态高亮描边 */
  hoverBeam?: boolean
}

export interface CardActionProps {
  /** 操作区右对齐 */
  alignRight?: boolean
}

export interface CardCoverProps {
  src: string
  height?: string | number
}

export interface CardEmits {}

export interface _CardExposed {}

export type CardExposed = DeconstructValue<_CardExposed>
