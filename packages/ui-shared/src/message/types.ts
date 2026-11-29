import type { DeconstructValue } from '@veltra/utils'
import type { AppContext, DefineComponent } from 'vue'

export type MessageType = 'success' | 'warn' | 'info' | 'error' | 'default'

export interface MessageCallbacks {
  onClose?: () => void
  /** 关闭结束后回调 */
  onClosed?: () => void
}

export interface MessageInstance {
  id: string
  close(): void
  /** 消息彻底销毁后的 Promise (包括动画结束) */
  onClosed: Promise<void>
}

type MessageAliasConfig<TProps extends MessagePropsBase> = Omit<
  TProps & MessageCallbacks,
  'type' | 'message'
>

export interface MessageApi<TProps extends MessagePropsBase = MessagePropsBase> {
  (options: (TProps & MessageCallbacks) | string): MessageInstance
  closeAll(): void
  success(message: string, config?: MessageAliasConfig<TProps>): MessageInstance
  warn(message: string, config?: MessageAliasConfig<TProps>): MessageInstance
  info(message: string, config?: MessageAliasConfig<TProps>): MessageInstance
  error(message: string, config?: MessageAliasConfig<TProps>): MessageInstance
  default(message: string, config?: MessageAliasConfig<TProps>): MessageInstance
  _context: AppContext | null
}

/** 两端消息的公共 Props。同语义字段与 desktop 一致。 */
export interface MessagePropsBase {
  message?: string
  type?: MessageType
  closable?: boolean
  /**
   * 持续时间, 单位ms
   * @default 3000
   */
  duration?: number
  /** 渲染html */
  html?: boolean
  icon?: DefineComponent
}

export interface MessageEmits {}

export interface _MessageExposed {}

/** 消息弹框组件组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type MessageExposed = DeconstructValue<_MessageExposed>
