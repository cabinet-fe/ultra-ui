// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { nextTick } from 'vue'

import type { MessageInstance } from '../../../types/message'
import { setOverlayContainer } from '../../_internal/overlay-container'
import { message } from '../message'

const activeInstances: MessageInstance[] = []

function track(inst: MessageInstance): MessageInstance {
  activeInstances.push(inst)
  return inst
}

afterEach(async () => {
  message.closeAll()
  await Promise.all(activeInstances.splice(0).map((inst) => inst.onClosed))
  await nextTick()
  message._context = null
  setOverlayContainer(undefined)
  document.body.innerHTML = ''
})

describe('Mobile message', () => {
  it('支持字符串调用、选项调用及快捷方法（success/error/warn/info/default）', async () => {
    const m1 = track(message('纯文本消息'))
    const m2 = track(
      message({ message: '<b>HTML内容</b>', html: true, duration: 0, closable: true })
    )
    const m3 = track(message.success('操作成功', { duration: 0 }))
    const m4 = track(message.error('操作失败', { duration: 0 }))
    const m5 = track(message.warn('警告提示', { duration: 0 }))
    const m6 = track(message.info('信息提示', { duration: 0 }))
    const m7 = track(message.default('默认提示', { duration: 0 }))
    await nextTick()

    const containers = document.body.querySelectorAll('ul.um-message__container')
    expect(containers).toHaveLength(1)

    const items = [...containers[0]!.querySelectorAll<HTMLElement>('.um-message')]
    expect(items).toHaveLength(7)
    expect(items[0]!.querySelector('.um-message__content')?.textContent?.trim()).toBe('纯文本消息')
    expect(items[1]!.querySelector('.um-message__content b')?.textContent).toBe('HTML内容')
    expect(items[1]!.querySelector('.um-message__close')).toBeTruthy()

    expect(items[2]!.classList.contains('um-message--color-success')).toBe(true)
    expect(items[3]!.classList.contains('um-message--color-danger')).toBe(true)
    expect(items[4]!.classList.contains('um-message--color-warning')).toBe(true)
    expect(items[5]!.classList.contains('um-message--color-info')).toBe(true)
    expect(items[6]!.classList.contains('um-message--color-default')).toBe(true)

    message.closeAll()
    await Promise.all([
      m1.onClosed,
      m2.onClosed,
      m3.onClosed,
      m4.onClosed,
      m5.onClosed,
      m6.onClosed,
      m7.onClosed
    ])
    expect(document.body.querySelector('ul.um-message__container')).toBeNull()
  })

  it('队列并发、单独 close()、onClosed 回调与 Promise、closeAll() 全清后销毁容器', async () => {
    const onClosed1 = vi.fn()
    const onClosed2 = vi.fn()
    const onClose2 = vi.fn()

    const m1 = track(message({ message: '第一条', duration: 0, onClosed: onClosed1 }))
    const m2 = track(
      message({
        message: '第二条',
        duration: 0,
        closable: true,
        onClose: onClose2,
        onClosed: onClosed2
      })
    )
    const m3 = track(message({ message: '第三条', duration: 0 }))
    await nextTick()

    expect(document.body.querySelectorAll('.um-message')).toHaveLength(3)

    // 关闭第一条：触发其 onClosed 回调并 resolve Promise，队列尚余两条时容器不销毁
    m1.close()
    await m1.onClosed
    expect(onClosed1).toHaveBeenCalledTimes(1)
    expect(document.body.querySelector('ul.um-message__container')).not.toBeNull()
    expect(document.body.querySelectorAll('.um-message')).toHaveLength(2)

    // 点击第二条关闭按钮：触发用户 onClose 与 onClosed
    document.body.querySelector<HTMLButtonElement>('.um-message__close')!.click()
    await m2.onClosed
    expect(onClose2).toHaveBeenCalledTimes(1)
    expect(onClosed2).toHaveBeenCalledTimes(1)
    expect(document.body.querySelectorAll('.um-message')).toHaveLength(1)

    // closeAll 清空剩余消息并在关闭完成后销毁容器
    message.closeAll()
    await m3.onClosed
    expect(document.body.querySelector('ul.um-message__container')).toBeNull()
  })

  it('支持自定义 overlayContainer 挂载，宿主失联后自动重建到新容器', async () => {
    const host1 = document.createElement('div')
    document.body.appendChild(host1)
    setOverlayContainer(host1)

    const m1 = track(message({ message: '旧容器消息', duration: 0 }))
    await nextTick()
    expect(host1.querySelector('ul.um-message__container')).not.toBeNull()
    expect(host1.textContent).toContain('旧容器消息')

    // 模拟设备外壳卸载导致原宿主失联，切换到新容器
    host1.remove()
    const host2 = document.createElement('div')
    document.body.appendChild(host2)
    setOverlayContainer(host2)

    const m2 = track(message({ message: '新容器消息', duration: 0 }))
    await nextTick()

    const rebuilt = host2.querySelector('ul.um-message__container')
    expect(rebuilt).not.toBeNull()
    expect(rebuilt!.textContent).toContain('新容器消息')

    message.closeAll()
    await Promise.all([m1.onClosed, m2.onClosed])
    expect(host2.querySelector('ul.um-message__container')).toBeNull()
    host2.remove()
  })
})
