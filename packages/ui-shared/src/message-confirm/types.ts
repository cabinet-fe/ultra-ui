import type { ColorType, ComponentProps, DeconstructValue } from '@veltra/utils'
import type { AppContext } from 'vue'

export type MessageConfirmAction = 'confirm' | 'cancel'

export interface MessageConfirmCallbacks {
  onClose?: (action: MessageConfirmAction) => void
  /** 关闭动画结束后回调 */
  onClosed?: (action: MessageConfirmAction) => void
}

export interface MessageConfirmInstance {
  id: string
  /** 手动关闭，未指定操作时视为 cancel */
  close(action?: MessageConfirmAction): void
  /** 彻底关闭（含动画结束）后的 Promise，值为用户操作 */
  onClosed: Promise<MessageConfirmAction>
}

type MessageConfirmShortcutConfig<TProps extends MessageConfirmPropsBase> = Omit<
  TProps & MessageConfirmCallbacks,
  'message' | 'confirmButtonType'
>

export interface MessageConfirmApi<
  TProps extends MessageConfirmPropsBase = MessageConfirmPropsBase
> {
  (options: (TProps & MessageConfirmCallbacks) | string): MessageConfirmInstance
  primary(message: string, config?: MessageConfirmShortcutConfig<TProps>): MessageConfirmInstance
  success(message: string, config?: MessageConfirmShortcutConfig<TProps>): MessageConfirmInstance
  info(message: string, config?: MessageConfirmShortcutConfig<TProps>): MessageConfirmInstance
  warning(message: string, config?: MessageConfirmShortcutConfig<TProps>): MessageConfirmInstance
  danger(message: string, config?: MessageConfirmShortcutConfig<TProps>): MessageConfirmInstance
  closeAll(): void
  _context: AppContext | null
}

/** 两端确认框的公共 Props。同语义字段与 desktop 一致。 */
export interface MessageConfirmPropsBase extends ComponentProps {
  title?: string
  message: string
  confirmButtonText?: string
  /** 取消按钮文字，为空则不显示 */
  cancelButtonText?: string
  confirmButtonType?: ColorType
  /** 层级，默认由 API 创建时自增分配 */
  zIndex?: number
}

export interface MessageConfirmEmits {
  (e: 'close', action: MessageConfirmAction): void
}

export interface _MessageConfirmExposed {}

/** 消息确认框组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type MessageConfirmExposed = DeconstructValue<_MessageConfirmExposed>
