import type { DrawerBaseProps } from '@veltra/ui-shared/drawer/types.ts'

export type {
  DrawerEmits,
  DrawerExposed,
  DrawerMode,
  _DrawerExposed
} from '@veltra/ui-shared/drawer/types.ts'

/** 抽屉方位（NutUI 惯例 prop 名），决定滑出方向与对应边缘的拖拽关闭手势 */
export type DrawerPlacement = 'left' | 'right' | 'top' | 'bottom'

export interface DrawerProps extends DrawerBaseProps {
  /** 抽屉方位，默认 bottom（移动端惯例底部面板） */
  placement?: DrawerPlacement
}
