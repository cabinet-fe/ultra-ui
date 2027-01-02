// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, ref } from 'vue'

import type { DrawerPlacement } from '../../../types/drawer'
import { setOverlayContainer } from '../../_internal/overlay-container'
import UDrawer from '../drawer.vue'

function mountDrawer(
  props: Record<string, unknown> = {},
  handlers: { onClose?: () => void; onClosed?: () => void } = {}
) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const { modelValue = false, ...rest } = props
  const model = ref(modelValue === true)
  const closedCount = ref(0)

  const app = createApp({
    render: () =>
      h(
        UDrawer,
        {
          ...rest,
          modelValue: model.value,
          'onUpdate:modelValue': (value: boolean) => {
            model.value = value
          },
          onClose: () => handlers.onClose?.(),
          onClosed: () => {
            closedCount.value += 1
            handlers.onClosed?.()
          }
        },
        () => '抽屉内容'
      )
  })
  app.mount(host)

  return {
    host,
    model,
    closedCount,
    panel: (root: ParentNode = document.body) => root.querySelector<HTMLElement>('.um-drawer'),
    overlay: (root: ParentNode = document.body) =>
      root.querySelector<HTMLElement>('.um-drawer-overlay'),
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

async function openDrawer(ctx: ReturnType<typeof mountDrawer>, root: ParentNode = document.body) {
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

describe('Mobile UDrawer', () => {
  it('支持四个 placement 方向类名及 title / showClose 渲染', async () => {
    const placements: DrawerPlacement[] = ['bottom', 'top', 'left', 'right']

    for (const placement of placements) {
      const ctx = mountDrawer({ placement, title: `方向-${placement}`, showClose: true })
      try {
        await openDrawer(ctx)
        const panel = ctx.panel()!
        expect(panel.classList.contains(`is-${placement}`)).toBe(true)
        expect(panel.querySelector('.um-drawer__title')?.textContent).toBe(`方向-${placement}`)
        expect(panel.querySelector('.um-drawer__close')).toBeTruthy()
        expect(panel.querySelector('.um-drawer__content')?.textContent).toBe('抽屉内容')
      } finally {
        ctx.unmount()
      }
    }

    // 不传 title 且 showClose 为假时不渲染头部
    const bare = mountDrawer()
    try {
      await openDrawer(bare)
      expect(bare.panel()!.classList.contains('is-bottom')).toBe(true)
      expect(bare.panel()!.querySelector('.um-drawer__header')).toBeNull()
    } finally {
      bare.unmount()
    }
  })

  it('点击关闭按钮或遮罩触发 close、同步 v-model 并在关闭链路结束后触发 closed', async () => {
    const order: string[] = []
    const ctx = mountDrawer(
      { title: '筛选', showClose: true },
      { onClose: () => order.push('close'), onClosed: () => order.push('closed') }
    )

    try {
      // 点击关闭按钮
      await openDrawer(ctx)
      ctx.panel()!.querySelector<HTMLButtonElement>('.um-drawer__close')!.click()
      expect(ctx.model.value).toBe(false)
      expect(order).toEqual(['close'])

      await vi.waitFor(() => {
        expect(ctx.overlay()).toBeNull()
        expect(order).toEqual(['close', 'closed'])
      })

      // 点击抽屉内容不关闭，点击遮罩关闭
      await openDrawer(ctx)
      ctx.panel()!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await nextTick()
      expect(ctx.model.value).toBe(true)

      ctx.overlay()!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      expect(ctx.model.value).toBe(false)
      await vi.waitFor(() => {
        expect(ctx.overlay()).toBeNull()
        expect(order).toEqual(['close', 'closed', 'close', 'closed'])
      })
    } finally {
      ctx.unmount()
    }
  })

  it('从未打开时不触发 closed，关闭过程中重新打开不会卡死或误发 closed', async () => {
    const ctx = mountDrawer({ showClose: true })
    try {
      await nextTick()
      await nextTick()
      expect(ctx.closedCount.value).toBe(0)

      await openDrawer(ctx)

      // 同步重开
      ctx.panel()!.querySelector<HTMLButtonElement>('.um-drawer__close')!.click()
      expect(ctx.model.value).toBe(false)
      ctx.model.value = true
      await nextTick()
      await nextTick()

      expect(ctx.model.value).toBe(true)
      expect(ctx.panel()).toBeTruthy()
      expect(ctx.closedCount.value).toBe(0)

      // 离场一拍后重开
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

  it('打开时锁定滚动并在关闭后恢复，支持自定义 overlayContainer 挂载', async () => {
    const bodyCtx = mountDrawer({ title: '默认容器' })
    try {
      await openDrawer(bodyCtx)
      expect(document.body.style.position).toBe('fixed')
      expect(document.body.style.overflow).toBe('hidden')

      bodyCtx.overlay()!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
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

    const customCtx = mountDrawer({ title: '设备壳容器' })
    try {
      await openDrawer(customCtx, customContainer)
      expect(customContainer.querySelector('.um-drawer')).toBeTruthy()
      expect(scrollEl.style.overflow).toBe('hidden')
      expect(document.body.style.position).toBe('')

      customCtx.overlay(customContainer)!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await vi.waitFor(() => {
        expect(customCtx.closedCount.value).toBe(1)
        expect(customContainer.querySelector('.um-drawer-overlay')).toBeNull()
        expect(scrollEl.style.overflow).toBe('')
      })
    } finally {
      customCtx.unmount()
      customContainer.remove()
      scrollEl.remove()
    }
  })
})
