import { setStyles, zIndex } from '@veltra/utils'
import { h, render, shallowReactive, type AppContext, type Component } from 'vue'

export type MessageControllerType = 'success' | 'warn' | 'info' | 'error' | 'default'

/** 消息配置所需的最小结构约束 */
export interface MessageControllerOptions {
  message?: string
  type?: MessageControllerType
  /** 关闭结束后回调 */
  onClosed?: () => void
}

export interface MessageControllerInstance {
  id: string
  close(): void
  /** 消息彻底销毁后的 Promise（包含离开动画结束） */
  onClosed: Promise<void>
}

export interface MessageController<
  TOptions extends MessageControllerOptions = MessageControllerOptions
> {
  (options: TOptions | string): MessageControllerInstance
  closeAll(): void
  success(message: string, config?: Omit<TOptions, 'type' | 'message'>): MessageControllerInstance
  warn(message: string, config?: Omit<TOptions, 'type' | 'message'>): MessageControllerInstance
  info(message: string, config?: Omit<TOptions, 'type' | 'message'>): MessageControllerInstance
  error(message: string, config?: Omit<TOptions, 'type' | 'message'>): MessageControllerInstance
  default(message: string, config?: Omit<TOptions, 'type' | 'message'>): MessageControllerInstance
  _context: AppContext | null
}

export interface CreateMessageControllerParams {
  /** 消息队列渲染组件，需接收 messages / onClosed / onClose */
  boxComponent: Component
  /** 挂载容器 ul 的 className */
  containerClass: string
  /** 获取挂载目标容器，默认 document.body */
  getMountTarget?: () => HTMLElement
}

const MESSAGE_TYPES: readonly MessageControllerType[] = [
  'success',
  'warn',
  'info',
  'error',
  'default'
]

/**
 * 创建命令式消息队列控制器，统一管理容器挂载、z-index、消息队列与关闭生命周期。
 */
export function createMessageController<
  TOptions extends MessageControllerOptions = MessageControllerOptions
>(params: CreateMessageControllerParams): MessageController<TOptions> {
  const { boxComponent, containerClass, getMountTarget = () => document.body } = params

  type MessageItem = Omit<TOptions, 'onClosed'> & { key: string }

  let container: HTMLElement | null = null
  const messages = shallowReactive<MessageItem[]>([])
  const closedCallbacks = new Map<string, () => void>()

  let uid = 0

  const destroy = () => {
    if (!container) return
    render(null, container)
    container.remove()
    container = null
  }

  const handleClosed = (id: string) => {
    const cb = closedCallbacks.get(id)
    if (!cb) return

    closedCallbacks.delete(id)
    try {
      cb()
    } finally {
      // 没有活跃消息（含离场过渡中）时销毁容器，保持页面干净
      if (closedCallbacks.size === 0) destroy()
    }
  }

  /** 触发关闭（仅从队列移除，交给过渡动画结束后再触发 onClosed） */
  const handleClose = (id: string) => {
    const index = messages.findIndex((item) => item.key === id)
    if (index !== -1) messages.splice(index, 1)
  }

  /** 容器失联重建前结算已不在队列中（离场过渡被中断）的孤儿消息，防止 Promise 挂起或泄漏 */
  const settleOrphaned = () => {
    if (closedCallbacks.size === 0) return
    const activeIds = new Set(messages.map((item) => item.key))
    const orphans: Array<() => void> = []
    for (const [id, cb] of closedCallbacks) {
      if (activeIds.has(id)) continue
      closedCallbacks.delete(id)
      orphans.push(cb)
    }
    for (const cb of orphans) {
      try {
        cb()
      } catch {
        // 隔离用户回调异常，避免阻断其余消息结算与新容器重建
      }
    }
  }

  const ensureContainer = () => {
    // 自定义挂载宿主可能随视图卸载而失联，失联时清理旧树、结算离场中消息并重建
    if (container?.isConnected) return container
    if (container) {
      render(null, container)
      container = null
      settleOrphaned()
    }

    container = document.createElement('ul')
    container.className = containerClass
    getMountTarget().appendChild(container)
    return container
  }

  const updateView = () => {
    const el = ensureContainer()
    setStyles(el, { zIndex: zIndex() })

    const vnode = h(boxComponent, {
      messages,
      onClosed: handleClosed,
      onClose: (index: number) => messages.splice(index, 1)
    })

    vnode.appContext = message._context
    render(vnode, el)
  }

  const createMessage = (options: TOptions): MessageControllerInstance => {
    const { onClosed: userOnClosed, ...messageOptions } = options
    const id = `msg_${uid++}`

    let resolveClosed!: () => void
    const onClosed = new Promise<void>((resolve) => {
      resolveClosed = resolve
    })

    closedCallbacks.set(id, () => {
      resolveClosed()
      userOnClosed?.()
    })

    messages.push({ key: id, ...messageOptions })
    updateView()

    return { id, close: () => handleClose(id), onClosed }
  }

  const message = ((options: TOptions | string) => {
    const mergedOptions = (typeof options === 'string' ? { message: options } : options) as TOptions
    return createMessage(mergedOptions)
  }) as MessageController<TOptions>

  message._context = null

  for (const type of MESSAGE_TYPES) {
    message[type] = (msg, config) => message({ ...config, message: msg, type } as TOptions)
  }

  message.closeAll = () => {
    messages.splice(0)
  }

  return message
}
