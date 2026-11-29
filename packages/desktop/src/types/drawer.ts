import type { DrawerBaseProps } from '@veltra/ui-shared/drawer/types.ts'

export type {
  DrawerEmits,
  DrawerExposed,
  DrawerMode,
  _DrawerExposed
} from '@veltra/ui-shared/drawer/types.ts'

export type DrawerDirection = 'left' | 'right' | 'top' | 'bottom'

export interface DrawerProps extends DrawerBaseProps {
  direction?: DrawerDirection

  /**
   * 抽屉尺寸；左右方向为宽度，上下方向为高度，数字按 px 处理
   * @description 不传时走主题 token `--u-drawer-size`（默认 320px）
   */
  size?: number | string

  /** 是否允许按 Esc 关闭抽屉，默认 true */
  closeOnEsc?: boolean
  /** 打开时是否锁定 body 滚动，默认 true */
  lockScroll?: boolean
}
