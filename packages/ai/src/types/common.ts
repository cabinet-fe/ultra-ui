export type { AiLocale } from '../components/_shared/locale'

/** 浮层弹出方向 */
export type AiPopoverDirection = 'top' | 'bottom' | 'left' | 'right'

/** 浮层对齐方式 */
export type AiPopoverAlignment = 'center' | 'start' | 'end'

/** 浮层定位公共 props */
export interface AiPopoverPlacement {
  /** 面板弹出方向 */
  direction?: AiPopoverDirection
  /** 面板对齐方式 */
  alignment?: AiPopoverAlignment
}
