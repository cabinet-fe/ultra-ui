import type { DialogBaseEmits, DialogBaseProps } from '@veltra/ui-shared/dialog/types.ts'

export type {
  DialogExposed,
  DialogTransition,
  _DialogExposed
} from '@veltra/ui-shared/dialog/types.ts'

/** 对话框正文水平对齐（NutUI 惯例默认居中，表单等场景可切左对齐） */
export type DialogContentAlign = 'left' | 'center' | 'right'

export interface DialogProps extends DialogBaseProps {
  /** 确认按钮文字；传入 #footer 插槽时整个按钮组由插槽接管 */
  confirmText?: string
  cancelText?: string
  showCancel?: boolean
  verticalActions?: boolean
  contentAlign?: DialogContentAlign
}

export interface DialogEmits extends DialogBaseEmits {
  /** 点击确认按钮（默认随点击关闭） */
  (e: 'confirm'): void
  /** 点击取消按钮（默认随点击关闭） */
  (e: 'cancel'): void
}
