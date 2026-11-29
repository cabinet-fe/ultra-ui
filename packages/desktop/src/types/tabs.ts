import type {
  TabsBarBaseProps,
  TabsBaseEmits,
  TabsBaseProps
} from '@veltra/ui-shared/tabs/types.ts'

export type { TabItem, TabsExposed, _TabsExposed } from '@veltra/ui-shared/tabs/types.ts'

export interface TabsProps extends TabsBaseProps {}

export interface TabsEmits extends TabsBaseEmits {}

/** desktop 横向标签栏。位置只接受 top / bottom，并带 block。 */
export interface TabsHorizontalProps extends TabsBarBaseProps {
  /**
   * 是否填充父容器宽度
   * @description 开启时 header 容器占满父容器宽度，背景完整铺开；tab-item 自身宽度保持不变
   * @default false
   */
  block?: boolean
  /**
   * @default 'top'
   */
  position?: 'top' | 'bottom'
}

/** desktop 纵向标签栏。位置只接受 left / right，没有 block。 */
export interface TabsVerticalProps extends TabsBarBaseProps {
  /**
   * @default 'left'
   */
  position?: 'left' | 'right'
}

export interface TabsHorizontalEmits extends TabsBaseEmits {}

export interface TabsVerticalEmits extends TabsBaseEmits {}

export interface _TabsHorizontalExposed {}

export interface TabsHorizontalExposed {}

export interface _TabsVerticalExposed {}

export interface TabsVerticalExposed {}
