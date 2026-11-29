import { setStyles, zIndex } from '@veltra/utils'
import { h, render, shallowReactive, type Component } from 'vue'

import { createLayerContainer, type LayerContainerOptions } from '../imperative/layer-container'
import type { MessageApi, MessageCallbacks, MessageInstance, MessagePropsBase } from './types'

export interface MessageHost extends Pick<LayerContainerOptions, 'mount' | 'detach' | 'reusable'> {
  containerClass: string
  Box: Component
}

export function createMessage<TProps extends MessagePropsBase = MessagePropsBase>(
  host: MessageHost
): MessageApi<TProps> {
  type MessageItem = Omit<TProps & MessageCallbacks, 'onClosed'> & { key: string }

  const messages = shallowReactive<MessageItem[]>([])
  const closedCallbacks = new Map<string, () => void>()

  /** 正在显示的 DOM 节点数（含离场动画） */
  let activeCount = 0
  let uid = 0

  const layer = createLayerContainer({
    tag: 'ul',
    className: host.containerClass,
    mount: host.mount,
    detach: host.detach,
    reusable: host.reusable
  })

  const handleClosed = (id: string) => {
    activeCount--

    const cb = closedCallbacks.get(id)
    if (cb) {
      cb()
      closedCallbacks.delete(id)
    }

    // 没有活跃消息时销毁容器。回调里若又打开了消息，则保留容器
    if (activeCount === 0) layer.destroy()
  }

  const handleClose = (id: string) => {
    const index = messages.findIndex((item) => item.key === id)
    if (index !== -1) messages.splice(index, 1)
  }

  const updateView = () => {
    const el = layer.ensure()
    setStyles(el, { zIndex: zIndex() })

    const vnode = h(host.Box, {
      messages,
      onClosed: handleClosed,
      onClose: (index: number) => {
        messages.splice(index, 1)
      }
    })

    vnode.appContext = message._context
    render(vnode, el)
  }

  const open = (options: TProps & MessageCallbacks): MessageInstance => {
    const { onClosed: userOnClosed, ...messageOptions } = options
    const id = `msg_${uid++}`
    activeCount++

    let resolveClosed: () => void
    const onClosed = new Promise<void>((resolve) => {
      resolveClosed = resolve
    })

    closedCallbacks.set(id, () => {
      userOnClosed?.()
      resolveClosed()
    })

    messages.push({ key: id, ...messageOptions })
    updateView()

    return { id, close: () => handleClose(id), onClosed }
  }

  const message = ((options: (TProps & MessageCallbacks) | string) => {
    const merged = typeof options === 'string' ? { message: options } : options
    return open(merged as TProps & MessageCallbacks)
  }) as MessageApi<TProps>

  message._context = null

  const messageTypes = ['success', 'warn', 'info', 'error', 'default'] as const
  messageTypes.forEach((type) => {
    message[type] = (msg, config) =>
      message({ ...config, message: msg, type } as TProps & MessageCallbacks)
  })

  message.closeAll = () => {
    messages.splice(0)
  }

  return message
}
