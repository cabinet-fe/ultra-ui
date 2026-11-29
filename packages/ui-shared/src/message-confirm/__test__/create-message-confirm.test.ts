// @vitest-environment happy-dom

import { afterEach, describe, expect, it } from 'vite-plus/test'
import { defineComponent, h, nextTick, type PropType } from 'vue'

import { createMessageConfirm } from '../create-message-confirm'
import type { MessageConfirmAction, MessageConfirmPropsBase } from '../types'

interface Item {
  key: string
  message?: string
  confirmButtonType?: string
  zIndex?: number
}

function setup() {
  const parent = document.createElement('div')
  document.body.appendChild(parent)

  let emitClosed: (id: string) => void = () => {}
  const opens: number[] = []
  const idles: number[] = []

  const Box = defineComponent({
    name: 'MessageConfirmStub',
    props: { confirms: { type: Array as PropType<Item[]>, required: true } },
    emits: ['close', 'closed'],
    setup(props, { emit }) {
      emitClosed = (id) => emit('closed', id)
      return () =>
        h(
          'div',
          props.confirms.map((item) =>
            h(
              'span',
              {
                class: 'item',
                'data-key': item.key,
                'data-type': item.confirmButtonType,
                'data-z': item.zIndex
              },
              item.message
            )
          )
        )
    }
  })

  const messageConfirm = createMessageConfirm<MessageConfirmPropsBase>({
    containerClass: 'u-message-confirm__container',
    Box,
    mount: (container) => parent.appendChild(container),
    detach: (container) => parent.removeChild(container),
    onFirstOpen: () => opens.push(opens.length + 1),
    onLastClosed: () => idles.push(idles.length + 1)
  })

  return {
    parent,
    messageConfirm,
    opens,
    idles,
    leave: (id: string) => emitClosed(id),
    texts: () => [...parent.querySelectorAll('.item')].map((el) => el.textContent)
  }
}

describe('createMessageConfirm', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('创建确认框并记录显式层级与按钮类型', async () => {
    const { messageConfirm, parent, texts } = setup()

    const named = messageConfirm('删除吗')
    const custom = messageConfirm.danger('危险', { zIndex: 5000 })
    await nextTick()

    expect(named.id).toBe('confirm_0')
    expect(custom.id).toBe('confirm_1')
    expect(parent.querySelectorAll('div.u-message-confirm__container')).toHaveLength(1)
    expect(texts()).toEqual(['删除吗', '危险'])
    expect(parent.querySelector('[data-key="confirm_1"]')?.getAttribute('data-type')).toBe('danger')
    expect(parent.querySelector('[data-key="confirm_1"]')?.getAttribute('data-z')).toBe('5000')
    expect(parent.querySelector('div')?.style.zIndex).toBe('5000')
  })

  it('关闭时带上操作，未指定则视为 cancel，并在全部离场后卸载', async () => {
    const closed: MessageConfirmAction[] = []
    const { messageConfirm, parent, texts, leave, opens, idles } = setup()

    const first = messageConfirm({ message: '一', onClosed: (action) => closed.push(action) })
    messageConfirm('二')
    await nextTick()
    expect(opens).toEqual([1])

    first.close('confirm')
    await nextTick()
    expect(texts()).toEqual(['二'])
    expect(idles).toEqual([])

    leave(first.id)
    await expect(first.onClosed).resolves.toBe('confirm')
    expect(closed).toEqual(['confirm'])
    expect(parent.querySelector('div.u-message-confirm__container')).toBeTruthy()

    messageConfirm.closeAll()
    await nextTick()
    expect(texts()).toEqual([])
    expect(idles).toEqual([])

    const secondId = 'confirm_1'
    leave(secondId)
    expect(idles).toEqual([1])
    expect(parent.querySelector('div.u-message-confirm__container')).toBeNull()
  })

  it('close() 不传操作时按 cancel 结束', async () => {
    const { messageConfirm, leave } = setup()
    const inst = messageConfirm('再想想')
    await nextTick()

    inst.close()
    leave(inst.id)
    await expect(inst.onClosed).resolves.toBe('cancel')
  })

  it('两个实例的队列与开关回调互不影响', async () => {
    const left = setup()
    const right = setup()

    left.messageConfirm('左')
    right.messageConfirm('右')
    await nextTick()

    expect(left.texts()).toEqual(['左'])
    expect(right.texts()).toEqual(['右'])
    expect(left.opens).toEqual([1])
    expect(right.opens).toEqual([1])
  })
})
