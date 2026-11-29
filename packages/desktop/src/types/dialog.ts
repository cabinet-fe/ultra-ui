import type { DialogBaseEmits, DialogBaseProps } from '@veltra/ui-shared/dialog/types.ts'
import type { ComponentSize } from '@veltra/utils'

export type {
  DialogExposed,
  DialogTransition,
  _DialogExposed
} from '@veltra/ui-shared/dialog/types.ts'

export interface DialogProps extends DialogBaseProps {
  size?: ComponentSize
  /** 是否允许按 Esc 关闭弹框，默认 true */
  closeOnEsc?: boolean
  /** 打开时是否锁定 body 滚动，默认 true */
  lockScroll?: boolean
}

export interface DialogEmits extends DialogBaseEmits {}
