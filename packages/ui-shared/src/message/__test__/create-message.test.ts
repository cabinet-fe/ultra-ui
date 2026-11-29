// @vitest-environment happy-dom

import { afterEach, describe, expect, it } from 'vite-plus/test'
import { defineComponent, h, nextTick, type PropType } from 'vue'

import { createMessage, type MessageHost } from '../create-message'
import type { MessagePropsBase } from '../types'

interface Item {
  key: string
  message?: string
  type?: string
}

function setup(reusable?: MessageHost['reusable']) {
  const parent = document.createElement('div')
  document.body.appendChild(parent)

  let emitClosed: (id: string) => void = () => {}
  let emitClose: (index: number) => void = () => {}

  const Box = defineComponent({
    name: 'MessageStub',
    props: { messages: { type: Array as PropType<Item[]>, required: true } },
    emits: ['close', 'closed'],
    setup(props, { emit }) {
      emitClosed = (id) => emit('closed', id)
      emitClose = (index) => emit('close', index)
      return () =>
        h(
          'div',
          props.messages.map((item) =>
            h('span', { class: 'item', 'data-key': item.key, 'data-type': item.type }, item.message)
          )
        )
    }
  })

  const message = createMessage<MessagePropsBase>({
    containerClass: 'u-message__container',
    Box,
    mount: (container) => parent.appendChild(container),
    detach: (container) => parent.removeChild(container),
    reusable
  })

  return {
    parent,
    message,
    leave: (id: string) => emitClosed(id),
    closeAt: (index: number) => emitClose(index),
    texts: () => [...parent.querySelectorAll('.item')].map((el) => el.textContent)
  }
}

describe('createMessage', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('字符串与类型快捷方法入队，并挂到同一个容器', async () => {
    const { message, parent, texts } = setup()

    const plain = message('你好')
    const ok = message.success('成功')
    await nextTick()

    expect(plain.id).toBe('msg_0')
    expect(ok.id).toBe('msg_1')
    expect(parent.querySelectorAll('ul.u-message__container')).toHaveLength(1)
    expect(texts()).toEqual(['你好', '成功'])
    expect(parent.querySelector('[data-key="msg_1"]')?.getAttribute('data-type')).toBe('success')
    expect(parent.querySelector('ul')?.style.zIndex).not.toBe('')
  })

  it('按 id 或列表下标关闭一项，其余仍留在队列', async () => {
    const { message, texts, closeAt, leave } = setup()
    const first = message('一')
    const second = message('二')
    const third = message('三')
    await nextTick()

    first.close()
    await nextTick()
    expect(texts()).toEqual(['二', '三'])

    closeAt(0)
    await nextTick()
    expect(texts()).toEqual(['三'])

    leave(second.id)
    leave(first.id)
    await first.onClosed
    await second.onClosed
    expect(texts()).toEqual(['三'])
    expect(third.id).toBe('msg_2')
  })

  it('closeAll 清空队列，离场结束后销毁容器', async () => {
    const { message, parent, texts, leave } = setup()
    const first = message('一')
    const second = message('二')
    await nextTick()

    message.closeAll()
    await nextTick()
    expect(texts()).toEqual([])
    expect(parent.querySelector('ul')).toBeTruthy()

    leave(first.id)
    await first.onClosed
    expect(parent.querySelector('ul')).toBeTruthy()

    leave(second.id)
    await second.onClosed
    expect(parent.querySelector('ul')).toBeNull()
  })

  it('两个实例各自持有队列', async () => {
    const left = setup()
    const right = setup()

    left.message('左')
    right.message('右')
    await nextTick()

    expect(left.texts()).toEqual(['左'])
    expect(right.texts()).toEqual(['右'])
  })

  it('容器失联后重建，已在队列中的消息仍在', async () => {
    const { message, parent, texts } = setup((container) => container.isConnected)
    message('一')
    await nextTick()

    parent.querySelector('ul')?.remove()
    message('二')
    await nextTick()

    expect(parent.querySelectorAll('ul.u-message__container')).toHaveLength(1)
    expect(texts()).toEqual(['一', '二'])
  })
})
