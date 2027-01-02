// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, defineComponent, getCurrentInstance, h, nextTick, type AppContext } from 'vue'

import {
  createMessageController,
  type MessageControllerOptions
} from '../create-message-controller'

interface TestMessageOptions extends MessageControllerOptions {
  duration?: number
  closable?: boolean
}

function createMockBox() {
  let latestOnClosed: ((id: string) => void) | undefined
  let latestOnClose: ((index: number) => void) | undefined
  let capturedAppContext: AppContext | null = null

  const Box = defineComponent({
    name: 'MockMessageBox',
    props: {
      messages: { type: Array as () => Array<TestMessageOptions & { key: string }>, required: true }
    },
    emits: ['closed', 'close'],
    setup(props, { emit }) {
      const instance = getCurrentInstance()
      capturedAppContext = instance?.appContext ?? null
      latestOnClosed = (id: string) => emit('closed', id)
      latestOnClose = (index: number) => emit('close', index)

      return () =>
        h(
          'div',
          { class: 'mock-box' },
          props.messages.map((item) =>
            h(
              'li',
              {
                key: item.key,
                'data-id': item.key,
                'data-type': item.type ?? '',
                'data-duration': item.duration ?? ''
              },
              item.message ?? ''
            )
          )
        )
    }
  })

  return {
    Box,
    triggerClosed: (id: string) => latestOnClosed?.(id),
    triggerClose: (index: number) => latestOnClose?.(index),
    getCapturedAppContext: () => capturedAppContext
  }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('createMessageController', () => {
  it('基础调用、字符串简写、快捷方法与容器复用', async () => {
    const { Box, triggerClosed } = createMockBox()
    const message = createMessageController<TestMessageOptions>({
      boxComponent: Box,
      containerClass: 'u-test-message__container'
    })

    const m1 = message('纯文本消息')
    const m2 = message({ message: '对象配置', type: 'info', duration: 5000 })
    const m3 = message.success('成功消息', { closable: true })
    const m4 = message.warn('警告消息')
    const m5 = message.info('提示消息')
    const m6 = message.error('错误消息')
    const m7 = message.default('默认消息')
    await nextTick()

    expect(m1.id).toBe('msg_0')
    expect(m2.id).toBe('msg_1')

    // 多次调用只创建一个挂载容器
    const containers = document.body.querySelectorAll('ul.u-test-message__container')
    expect(containers).toHaveLength(1)
    expect(Number((containers[0] as HTMLElement).style.zIndex)).toBeGreaterThan(0)

    const items = [...containers[0]!.querySelectorAll('li')]
    expect(items.map((el) => el.textContent)).toEqual([
      '纯文本消息',
      '对象配置',
      '成功消息',
      '警告消息',
      '提示消息',
      '错误消息',
      '默认消息'
    ])
    expect(items.map((el) => el.getAttribute('data-type'))).toEqual([
      '',
      'info',
      'success',
      'warn',
      'info',
      'error',
      'default'
    ])
    expect(items[1]!.getAttribute('data-duration')).toBe('5000')

    // 清理全部消息以销毁容器
    for (const inst of [m1, m2, m3, m4, m5, m6, m7]) {
      inst.close()
      triggerClosed(inst.id)
    }
    await nextTick()
    expect(document.body.querySelector('ul.u-test-message__container')).toBeNull()
  })

  it('将 _context 挂载到 vnode.appContext', async () => {
    const { Box, triggerClosed, getCapturedAppContext } = createMockBox()
    const message = createMessageController<TestMessageOptions>({
      boxComponent: Box,
      containerClass: 'u-ctx-message__container'
    })

    const app = createApp({ render: () => null })
    message._context = app._context

    const inst = message('带上下文')
    await nextTick()
    expect(getCapturedAppContext()).toBe(app._context)

    inst.close()
    triggerClosed(inst.id)
  })

  it('自定义容器失联后自动重建并挂载到最新目标', async () => {
    const { Box, triggerClosed } = createMockBox()
    let mountTarget = document.createElement('div')
    mountTarget.id = 'host-1'
    document.body.appendChild(mountTarget)

    const message = createMessageController<TestMessageOptions>({
      boxComponent: Box,
      containerClass: 'u-mobile-message__container',
      getMountTarget: () => mountTarget
    })

    const m1 = message('第一条')
    await nextTick()
    expect(mountTarget.querySelector('ul.u-mobile-message__container')).not.toBeNull()

    // 模拟设备外壳卸载导致挂载宿主移除
    mountTarget.remove()

    const nextHost = document.createElement('div')
    nextHost.id = 'host-2'
    document.body.appendChild(nextHost)
    mountTarget = nextHost

    const m2 = message('重建后的消息')
    await nextTick()

    const rebuilt = nextHost.querySelector('ul.u-mobile-message__container')
    expect(rebuilt).not.toBeNull()
    expect(rebuilt!.textContent).toContain('重建后的消息')

    // 全部关闭后使用 container.remove() 正常销毁，不因不在 document.body 而抛错
    m1.close()
    triggerClosed(m1.id)
    m2.close()
    triggerClosed(m2.id)
    await nextTick()
    expect(nextHost.querySelector('ul.u-mobile-message__container')).toBeNull()
  })

  it('关闭流程：close / onClose / onClosed 回调与 Promise、全关闭后销毁容器', async () => {
    const { Box, triggerClosed, triggerClose } = createMockBox()
    const message = createMessageController<TestMessageOptions>({
      boxComponent: Box,
      containerClass: 'u-close-message__container'
    })

    const onClosedSpy1 = vi.fn()
    const onClosedSpy2 = vi.fn()
    let resolved1 = false
    let resolved2 = false

    const m1 = message({ message: '消息一', onClosed: onClosedSpy1 })
    const m2 = message({ message: '消息二', onClosed: onClosedSpy2 })
    m1.onClosed.then(() => {
      resolved1 = true
    })
    m2.onClosed.then(() => {
      resolved2 = true
    })
    await nextTick()

    // 实例 close() 仅从队列移除，不立即 resolve onClosed
    m1.close()
    await nextTick()
    expect(document.body.querySelectorAll('ul.u-close-message__container li')).toHaveLength(1)
    expect(onClosedSpy1).not.toHaveBeenCalled()
    expect(resolved1).toBe(false)

    // 离开动画结束后触发 onClosed：执行用户回调并 resolve Promise，仍有活跃消息不销毁容器
    triggerClosed(m1.id)
    await m1.onClosed
    expect(onClosedSpy1).toHaveBeenCalledTimes(1)
    expect(resolved1).toBe(true)
    expect(document.body.querySelector('ul.u-close-message__container')).not.toBeNull()

    // 重复触发同一 id 的 onClosed 保持幂等
    triggerClosed(m1.id)
    expect(onClosedSpy1).toHaveBeenCalledTimes(1)

    // 组件内触发 onClose 按索引移除，再触发 onClosed 后销毁容器
    triggerClose(0)
    await nextTick()
    expect(document.body.querySelectorAll('ul.u-close-message__container li')).toHaveLength(0)

    triggerClosed(m2.id)
    await m2.onClosed
    expect(onClosedSpy2).toHaveBeenCalledTimes(1)
    expect(resolved2).toBe(true)
    expect(document.body.querySelector('ul.u-close-message__container')).toBeNull()
  })

  it('closeAll 清空全部活跃消息，全部动画结束后销毁容器', async () => {
    const { Box, triggerClosed } = createMockBox()
    const message = createMessageController<TestMessageOptions>({
      boxComponent: Box,
      containerClass: 'u-all-message__container'
    })

    const m1 = message('A')
    const m2 = message('B')
    await nextTick()
    expect(document.body.querySelectorAll('ul.u-all-message__container li')).toHaveLength(2)

    message.closeAll()
    await nextTick()
    expect(document.body.querySelectorAll('ul.u-all-message__container li')).toHaveLength(0)

    triggerClosed(m1.id)
    expect(document.body.querySelector('ul.u-all-message__container')).not.toBeNull()
    triggerClosed(m2.id)
    await Promise.all([m1.onClosed, m2.onClosed])
    expect(document.body.querySelector('ul.u-all-message__container')).toBeNull()
  })

  it('离场中消息遭遇容器失联时立即结算孤儿回调，后续关闭可正常销毁容器', async () => {
    const { Box, triggerClosed } = createMockBox()
    let mountTarget = document.createElement('div')
    document.body.appendChild(mountTarget)

    const message = createMessageController<TestMessageOptions>({
      boxComponent: Box,
      containerClass: 'u-orphan-message__container',
      getMountTarget: () => mountTarget
    })

    const onClosed1 = vi.fn()
    const m1 = message({ message: '即将离场', onClosed: onClosed1 })
    await nextTick()

    // m1 触发关闭进入离场中（已不在 messages，但尚未触发 onClosed）
    m1.close()
    await nextTick()

    // 离场完成前挂载宿主卸载失联
    mountTarget.remove()
    const nextHost = document.createElement('div')
    document.body.appendChild(nextHost)
    mountTarget = nextHost

    // 发送新消息重建容器：应自动结算 m1，不泄漏计数或挂起 Promise
    const m2 = message('新宿主消息')
    await m1.onClosed
    expect(onClosed1).toHaveBeenCalledTimes(1)

    // 关闭 m2 后容器应正常销毁
    m2.close()
    triggerClosed(m2.id)
    await m2.onClosed
    expect(nextHost.querySelector('ul.u-orphan-message__container')).toBeNull()
  })

  it('用户 onClosed 回调同步抛错时仍 resolve Promise 并销毁容器', async () => {
    const { Box, triggerClosed } = createMockBox()
    const message = createMessageController<TestMessageOptions>({
      boxComponent: Box,
      containerClass: 'u-err-message__container'
    })

    const m = message({
      message: '异常回调',
      onClosed() {
        throw new Error('boom')
      }
    })
    await nextTick()

    m.close()
    expect(() => triggerClosed(m.id)).toThrow('boom')
    await m.onClosed
    expect(document.body.querySelector('ul.u-err-message__container')).toBeNull()
  })
})
