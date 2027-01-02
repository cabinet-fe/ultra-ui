// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, ref, type VNodeChild } from 'vue'

import { setOverlayContainer } from '../../_internal/overlay-container'
import UDialog from '../dialog.vue'

interface DialogHandlers {
  onConfirm?: () => void
  onCancel?: () => void
  onClosed?: () => void
}

interface DialogSlots {
  default?: () => VNodeChild
  header?: () => VNodeChild
  footer?: (scope: { close: () => void }) => VNodeChild
  trigger?: () => VNodeChild
}

function mountDialog(
  props: Record<string, unknown> = {},
  handlers: DialogHandlers = {},
  slots: DialogSlots = { default: () => '弹框内容' }
) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const { modelValue = false, ...rest } = props
  const model = ref(modelValue === true)
  const closedCount = ref(0)

  const app = createApp({
    render: () =>
      h(
        UDialog,
        {
          ...rest,
          modelValue: model.value,
          'onUpdate:modelValue': (value: boolean) => {
            model.value = value
          },
          onConfirm: () => handlers.onConfirm?.(),
          onCancel: () => handlers.onCancel?.(),
          onClosed: () => {
            closedCount.value += 1
            handlers.onClosed?.()
          }
        },
        slots
      )
  })
  app.mount(host)

  return {
    host,
    model,
    closedCount,
    panel: (root: ParentNode = document.body) => root.querySelector<HTMLElement>('.um-dialog'),
    overlay: (root: ParentNode = document.body) =>
      root.querySelector<HTMLElement>('.um-dialog__overlay'),
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

async function openDialog(ctx: ReturnType<typeof mountDialog>, root: ParentNode = document.body) {
  ctx.model.value = true
  await vi.waitFor(() => {
    expect(ctx.panel(root)).toBeTruthy()
  })
  await nextTick()
}

function resetBodyStyle() {
  document.body.style.position = ''
  document.body.style.top = ''
  document.body.style.left = ''
  document.body.style.width = ''
  document.body.style.overflow = ''
}

afterEach(() => {
  setOverlayContainer(undefined)
  resetBodyStyle()
  document.body.innerHTML = ''
})

describe('Mobile UDialog', () => {
  it('默认与自定义标题、按钮文案、showCancel: false 及 trigger 插槽', async () => {
    const ctx = mountDialog(
      { title: '删除确认', cancelText: '再想想', confirmText: '确定删除' },
      {},
      {
        default: () => '确认要删除吗？',
        trigger: () => h('button', { class: 'open-btn', type: 'button' }, '打开弹窗')
      }
    )

    try {
      expect(ctx.overlay()).toBeNull()

      ctx.host.querySelector<HTMLElement>('.open-btn')!.click()
      await vi.waitFor(() => {
        expect(ctx.panel()).toBeTruthy()
      })

      const panel = ctx.panel()!
      expect(panel.querySelector('.um-dialog__title')?.textContent?.trim()).toBe('删除确认')
      expect(panel.querySelector('.um-dialog__body')?.textContent?.trim()).toBe('确认要删除吗？')

      const buttons = [...panel.querySelectorAll<HTMLButtonElement>('.um-dialog__footer button')]
      expect(buttons.map((btn) => btn.textContent?.trim())).toEqual(['再想想', '确定删除'])
    } finally {
      ctx.unmount()
    }

    const noCancel = mountDialog({ header: '仅通知', showCancel: false })
    try {
      await openDialog(noCancel)
      const panel = noCancel.panel()!
      expect(panel.querySelector('.um-dialog__title')?.textContent?.trim()).toBe('仅通知')
      const buttons = [...panel.querySelectorAll<HTMLButtonElement>('.um-dialog__footer button')]
      expect(buttons.map((btn) => btn.textContent?.trim())).toEqual(['确认'])
    } finally {
      noCancel.unmount()
    }
  })

  it('点击取消、确认与关闭按钮分别走完关闭链路并触发 closed', async () => {
    const order: string[] = []
    const ctx = mountDialog(
      { title: '提示' },
      {
        onCancel: () => order.push('cancel'),
        onConfirm: () => order.push('confirm'),
        onClosed: () => order.push('closed')
      }
    )

    try {
      // 点击取消
      await openDialog(ctx)
      const cancelBtn = ctx
        .panel()!
        .querySelectorAll<HTMLButtonElement>('.um-dialog__footer button')[0]!
      cancelBtn.click()
      expect(ctx.model.value).toBe(false)
      await vi.waitFor(() => {
        expect(ctx.overlay()).toBeNull()
        expect(order).toEqual(['cancel', 'closed'])
      })

      // 点击确认
      await openDialog(ctx)
      const confirmBtn = ctx
        .panel()!
        .querySelectorAll<HTMLButtonElement>('.um-dialog__footer button')[1]!
      confirmBtn.click()
      expect(ctx.model.value).toBe(false)
      await vi.waitFor(() => {
        expect(ctx.overlay()).toBeNull()
        expect(order).toEqual(['cancel', 'closed', 'confirm', 'closed'])
      })

      // 点击关闭按钮
      await openDialog(ctx)
      ctx.panel()!.querySelector<HTMLButtonElement>('.um-dialog__close')!.click()
      expect(ctx.model.value).toBe(false)
      await vi.waitFor(() => {
        expect(ctx.overlay()).toBeNull()
        expect(order).toEqual(['cancel', 'closed', 'confirm', 'closed', 'closed'])
      })
    } finally {
      ctx.unmount()
    }
  })

  it('modal 为 true 时点击遮罩关闭且点击卡片不关，modal 为 false 时点击遮罩不关', async () => {
    const modalCtx = mountDialog({ modal: true })
    try {
      await openDialog(modalCtx)

      // 点击内容卡片不关闭
      modalCtx.panel()!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await nextTick()
      expect(modalCtx.model.value).toBe(true)

      // 点击遮罩关闭并触发 closed
      modalCtx.overlay()!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      expect(modalCtx.model.value).toBe(false)
      await vi.waitFor(() => {
        expect(modalCtx.closedCount.value).toBe(1)
        expect(modalCtx.overlay()).toBeNull()
      })
    } finally {
      modalCtx.unmount()
    }

    const nonModalCtx = mountDialog({ modal: false })
    try {
      await openDialog(nonModalCtx)
      nonModalCtx.overlay()!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await nextTick()
      await nextTick()

      expect(nonModalCtx.model.value).toBe(true)
      expect(nonModalCtx.panel()).toBeTruthy()
      expect(nonModalCtx.closedCount.value).toBe(0)
    } finally {
      nonModalCtx.unmount()
    }
  })

  it('从未打开时不触发 closed，关闭过程中重新打开不会卡死或误发 closed', async () => {
    const ctx = mountDialog({ title: '重开保护' })
    try {
      await nextTick()
      await nextTick()
      expect(ctx.closedCount.value).toBe(0)

      await openDialog(ctx)

      // 触发关闭后立刻重开
      ctx.panel()!.querySelector<HTMLButtonElement>('.um-dialog__close')!.click()
      expect(ctx.model.value).toBe(false)
      ctx.model.value = true
      await nextTick()
      await nextTick()

      expect(ctx.model.value).toBe(true)
      expect(ctx.panel()).toBeTruthy()
      expect(ctx.closedCount.value).toBe(0)

      // 进入离场一拍后重开，依然不误发 closed 且面板重新就位
      ctx.model.value = false
      await nextTick()
      ctx.model.value = true
      await vi.waitFor(() => {
        expect(ctx.panel()).toBeTruthy()
      })
      await nextTick()
      expect(ctx.closedCount.value).toBe(0)
    } finally {
      ctx.unmount()
    }
  })

  it('打开时锁定 body 滚动并在完全关闭后恢复，支持 setOverlayContainer 自定义容器', async () => {
    const bodyCtx = mountDialog({ title: '滚动锁' })
    try {
      await openDialog(bodyCtx)
      expect(document.body.style.position).toBe('fixed')
      expect(document.body.style.overflow).toBe('hidden')

      bodyCtx.model.value = false
      await vi.waitFor(() => {
        expect(bodyCtx.closedCount.value).toBe(1)
        expect(document.body.style.position).toBe('')
        expect(document.body.style.overflow).toBe('')
      })
    } finally {
      bodyCtx.unmount()
    }

    const customContainer = document.createElement('div')
    const scrollEl = document.createElement('div')
    document.body.append(customContainer, scrollEl)
    setOverlayContainer(customContainer, scrollEl)

    const customCtx = mountDialog({ title: '自定义容器' })
    try {
      await openDialog(customCtx, customContainer)
      expect(customContainer.querySelector('.um-dialog')).toBeTruthy()
      expect(scrollEl.style.overflow).toBe('hidden')
      expect(document.body.style.position).toBe('')

      customCtx.model.value = false
      await vi.waitFor(() => {
        expect(customCtx.closedCount.value).toBe(1)
        expect(customContainer.querySelector('.um-dialog__overlay')).toBeNull()
        expect(scrollEl.style.overflow).toBe('')
      })
    } finally {
      customCtx.unmount()
      customContainer.remove()
      scrollEl.remove()
    }
  })
})
