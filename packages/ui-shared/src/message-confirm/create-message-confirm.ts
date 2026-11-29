import { setStyles, zIndex } from '@veltra/utils'
import { h, render, shallowReactive, type Component } from 'vue'

import { createLayerContainer, type LayerContainerOptions } from '../imperative/layer-container'
import type {
  MessageConfirmAction,
  MessageConfirmApi,
  MessageConfirmCallbacks,
  MessageConfirmInstance,
  MessageConfirmPropsBase
} from './types'

export interface MessageConfirmHost extends Pick<
  LayerContainerOptions,
  'mount' | 'detach' | 'reusable'
> {
  containerClass: string
  Box: Component
  /** 队列从空变为有（mobile 锁定背景滚动） */
  onFirstOpen?: () => void
  /** 最后一个确认框离场动画结束（mobile 解锁背景滚动） */
  onLastClosed?: () => void
}

export function createMessageConfirm<
  TProps extends MessageConfirmPropsBase = MessageConfirmPropsBase
>(host: MessageConfirmHost): MessageConfirmApi<TProps> {
  type ConfirmItem = Omit<TProps & MessageConfirmCallbacks, 'onClosed'> & { key: string }

  const confirms = shallowReactive<ConfirmItem[]>([])
  const closedCallbacks = new Map<string, (action: MessageConfirmAction) => void>()
  /** 离场动画结束前记住用户操作 */
  const pendingActions = new Map<string, MessageConfirmAction>()

  /** 正在显示的 DOM 节点数（含离场动画） */
  let activeCount = 0
  let uid = 0

  const layer = createLayerContainer({
    tag: 'div',
    className: host.containerClass,
    mount: host.mount,
    detach: host.detach,
    reusable: host.reusable
  })

  const handleClosed = (key: string) => {
    activeCount--
    if (activeCount === 0) host.onLastClosed?.()

    const cb = closedCallbacks.get(key)
    if (cb) {
      cb(pendingActions.get(key) ?? 'cancel')
      closedCallbacks.delete(key)
    }
    pendingActions.delete(key)

    // 没有活跃确认框时销毁容器。回调里若又打开了确认框，则保留容器
    if (activeCount === 0) layer.destroy()
  }

  const handleClose = (key: string, action: MessageConfirmAction) => {
    pendingActions.set(key, action)
    const index = confirms.findIndex((item) => item.key === key)
    if (index !== -1) confirms.splice(index, 1)
  }

  const updateView = (layerZ: number) => {
    const el = layer.ensure()
    setStyles(el, { zIndex: layerZ })

    const vnode = h(host.Box, { confirms, onClosed: handleClosed, onClose: handleClose })
    vnode.appContext = messageConfirm._context
    render(vnode, el)
  }

  const open = (options: TProps & MessageConfirmCallbacks): MessageConfirmInstance => {
    const { onClosed: userOnClosed, ...confirmOptions } = options
    const id = `confirm_${uid++}`
    activeCount++
    if (activeCount === 1) host.onFirstOpen?.()

    let resolveClosed: (action: MessageConfirmAction) => void
    const onClosed = new Promise<MessageConfirmAction>((resolve) => {
      resolveClosed = resolve
    })

    closedCallbacks.set(id, (action) => {
      userOnClosed?.(action)
      resolveClosed(action)
    })

    const layerZ = confirmOptions.zIndex ?? zIndex()
    confirms.push({ ...confirmOptions, zIndex: layerZ, key: id })
    updateView(layerZ)

    return { id, close: (action = 'cancel') => handleClose(id, action), onClosed }
  }

  const messageConfirm = ((options: (TProps & MessageConfirmCallbacks) | string) => {
    return open(
      (typeof options === 'string' ? { message: options } : options) as TProps &
        MessageConfirmCallbacks
    )
  }) as MessageConfirmApi<TProps>

  messageConfirm._context = null

  const confirmTypes = ['primary', 'success', 'info', 'warning', 'danger'] as const
  confirmTypes.forEach((type) => {
    messageConfirm[type] = (msg, config) =>
      messageConfirm({ ...config, message: msg, confirmButtonType: type } as TProps &
        MessageConfirmCallbacks)
  })

  messageConfirm.closeAll = () => {
    confirms.splice(0)
  }

  return messageConfirm
}
