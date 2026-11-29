import type { DeconstructValue } from '@veltra/utils'

export type DialogTransition = 'fade-scale'

/** 两端同语义的对话框字段。尺寸、Esc 与滚动锁只在 desktop 上 extends。 */
export interface DialogBaseProps {
  modelValue?: boolean
  /** 弹框标题，header的别名 */
  title?: string
  /** 弹框头部内容，别名是header */
  header?: string
  modal?: boolean
  fullscreen?: boolean
  transition?: DialogTransition
}

export interface DialogBaseEmits {
  (e: 'update:modelValue', visible: boolean): void
  /** 对话框完全关闭后触发的事件 */
  (e: 'closed'): void
}

export interface _DialogExposed {
  close: () => void
}

/** 对话框组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type DialogExposed = DeconstructValue<_DialogExposed>
