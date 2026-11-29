// @vitest-environment happy-dom

import { Edit, House, Search, Setting } from '@veltra/icons/normal'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, type VNode } from 'vue'

import type { ToolbarActionItem, ToolbarProps } from '../../../types'
import UToolbar from '../toolbar.vue'

interface MountedToolbar {
  host: HTMLDivElement
  root: HTMLDivElement
  unmount: () => void
}

const cleanups: Array<() => void> = []

function mountToolbar(
  props: ToolbarProps & { onClick?: (item: ToolbarActionItem, e: MouseEvent) => void } = {},
  slots?: { item?: (scope: Record<string, unknown>) => VNode | VNode[] }
): MountedToolbar {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const app = createApp({ render: () => h(UToolbar, props, slots) })
  app.mount(host)

  const unmount = () => {
    app.unmount()
    host.remove()
  }
  cleanups.push(unmount)

  return { host, root: host.querySelector('.u-toolbar') as HTMLDivElement, unmount }
}

afterEach(() => {
  while (cleanups.length) {
    cleanups.pop()?.()
  }
  document.getElementById('pop-container')?.replaceChildren()
  vi.restoreAllMocks()
})

describe('UToolbar', () => {
  it('渲染 items 与 | 分隔线、直接渲染 svg（无 u-icon/label 冗余节点）', () => {
    const { root } = mountToolbar({
      items: [
        { key: 'home', icon: House, tip: '首页' },
        '|',
        { key: 'edit', icon: Edit, label: '编辑', tip: '编辑内容' }
      ]
    })

    expect(root.getAttribute('role')).toBe('toolbar')
    expect(root.getAttribute('aria-orientation')).toBe('horizontal')

    const buttons = root.querySelectorAll<HTMLButtonElement>('button.u-toolbar__item')
    expect(buttons.length).toBe(2)
    expect(buttons[0]!.getAttribute('type')).toBe('button')
    expect(buttons[0]!.getAttribute('aria-label')).toBe('首页')
    expect(buttons[0]!.querySelector('svg')).not.toBeNull()
    expect(buttons[0]!.querySelector('.u-icon')).toBeNull()

    expect(buttons[1]!.classList.contains('is-labeled')).toBe(true)
    expect(buttons[1]!.getAttribute('aria-label')).toBeNull()
    expect(buttons[1]!.textContent?.trim()).toBe('编辑')
    expect(buttons[1]!.querySelector('.u-toolbar__label')).toBeNull()

    const separators = root.querySelectorAll('[role="separator"]')
    expect(separators.length).toBe(1)
    expect(separators[0]!.getAttribute('aria-orientation')).toBe('vertical')
  })

  it('懒挂载单一共享 UTip：初始无弹层，悬停显示、移出隐藏', async () => {
    const { root } = mountToolbar({
      items: [
        { key: 'home', icon: House, tip: '首页' },
        { key: 'setting', icon: Setting, tip: '设置' }
      ]
    })

    // 初始未悬停时不挂载 UTip 内容
    expect(document.body.querySelector('.u-tip__content')).toBeNull()

    const buttons = root.querySelectorAll<HTMLButtonElement>('button.u-toolbar__item')
    buttons[0]!.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }))
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    expect(document.body.querySelector('.u-tip__content')?.textContent).toContain('首页')

    buttons[0]!.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }))
    await nextTick()
    expect(document.body.querySelector('.u-tip__content:not(.tip-leave-active)')).toBeNull()
  })

  it('点击触发 click emit；单项 disabled 屏蔽点击且不弹 Tip', async () => {
    const onEmitClick = vi.fn()

    const { root } = mountToolbar({
      items: [
        { key: 'edit', icon: Edit },
        { key: 'locked', icon: Setting, tip: '锁定', disabled: true }
      ],
      onClick: onEmitClick
    })

    const buttons = root.querySelectorAll<HTMLButtonElement>('button.u-toolbar__item')
    buttons[0]!.click()
    expect(onEmitClick).toHaveBeenCalledTimes(1)
    expect(onEmitClick.mock.calls[0]![0].key).toBe('edit')

    buttons[1]!.click()
    expect(onEmitClick).toHaveBeenCalledTimes(1)
    expect(buttons[1]!.classList.contains('is-disabled')).toBe(true)
    expect(buttons[1]!.disabled).toBe(true)

    buttons[1]!.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }))
    await nextTick()
    expect(document.body.querySelector('.u-tip__content:not(.tip-leave-active)')).toBeNull()
  })

  it('纵向隐藏文字并将 label 自动转为 aria-label 与 Tip 提示', async () => {
    const { root } = mountToolbar({
      direction: 'vertical',
      items: [
        { key: 'edit', icon: Edit, label: '编辑' },
        { key: 'search', icon: Search, label: '搜索', tip: '自定义搜索提示' }
      ]
    })

    const buttons = root.querySelectorAll<HTMLButtonElement>('button.u-toolbar__item')
    expect(buttons[0]!.classList.contains('is-labeled')).toBe(false)
    expect(buttons[0]!.textContent?.trim()).toBe('')
    expect(buttons[0]!.getAttribute('aria-label')).toBe('编辑')
    expect(buttons[1]!.getAttribute('aria-label')).toBe('自定义搜索提示')

    buttons[0]!.dispatchEvent(new MouseEvent('mouseenter', { bubbles: false }))
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    expect(document.body.querySelector('.u-tip__content')?.textContent).toContain('编辑')

    buttons[0]!.dispatchEvent(new MouseEvent('mouseleave', { bubbles: false }))
    await nextTick()
  })

  it('支持 shadow 开关、direction="vertical" 与三档 size 类名', () => {
    const { root: defaultRoot } = mountToolbar({ items: [{ key: 'home', icon: House }] })
    expect(defaultRoot.classList.contains('is-shadow')).toBe(true)
    expect(defaultRoot.classList.contains('u-toolbar--default')).toBe(true)
    expect(defaultRoot.classList.contains('u-toolbar--horizontal')).toBe(true)

    const { root: verticalRoot } = mountToolbar({
      shadow: false,
      direction: 'vertical',
      size: 'large',
      items: [{ key: 'home', icon: House }, '|', { key: 'edit', icon: Edit }]
    })
    expect(verticalRoot.classList.contains('is-shadow')).toBe(false)
    expect(verticalRoot.classList.contains('u-toolbar--large')).toBe(true)
    expect(verticalRoot.classList.contains('u-toolbar--vertical')).toBe(true)
    expect(verticalRoot.getAttribute('aria-orientation')).toBe('vertical')
    expect(verticalRoot.querySelector('[role="separator"]')?.getAttribute('aria-orientation')).toBe(
      'horizontal'
    )

    const { root: smallRoot } = mountToolbar({
      size: 'small',
      items: [{ key: 'home', icon: House }]
    })
    expect(smallRoot.classList.contains('u-toolbar--small')).toBe(true)
  })

  it('横向 magnify 模式下 pointermove 更新非禁用项缩放（1.4000），pointerleave 清除', () => {
    let rafCallback: FrameRequestCallback | null = null
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallback = cb
      return 1
    })
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
      rafCallback = null
    })

    const { root } = mountToolbar({
      magnify: true,
      items: [
        { key: 'home', icon: House },
        { key: 'disabled', icon: Setting, disabled: true }
      ]
    })

    expect(root.classList.contains('is-magnify')).toBe(true)

    const buttons = root.querySelectorAll<HTMLButtonElement>('button.u-toolbar__item')
    vi.spyOn(buttons[0]!, 'getBoundingClientRect').mockReturnValue({
      left: 80,
      width: 40,
      top: 0,
      height: 36,
      right: 120,
      bottom: 36,
      x: 80,
      y: 0,
      toJSON: () => ({})
    })
    vi.spyOn(buttons[1]!, 'getBoundingClientRect').mockReturnValue({
      left: 140,
      width: 40,
      top: 0,
      height: 36,
      right: 180,
      bottom: 36,
      x: 140,
      y: 0,
      toJSON: () => ({})
    })

    root.dispatchEvent(
      Object.assign(new Event('pointermove', { bubbles: true }), { clientX: 100, clientY: 18 })
    )
    expect(root.classList.contains('is-magnifying')).toBe(true)
    expect(rafCallback).not.toBeNull()
    rafCallback!(0)

    expect(buttons[0]!.style.getPropertyValue('--u-toolbar-scale')).toBe('1.4000')
    expect(buttons[1]!.style.getPropertyValue('--u-toolbar-scale')).toBe('1')

    root.dispatchEvent(new Event('pointerleave', { bubbles: true }))
    expect(root.classList.contains('is-magnifying')).toBe(false)
    expect(buttons[0]!.style.getPropertyValue('--u-toolbar-scale')).toBe('')
    expect(buttons[1]!.style.getPropertyValue('--u-toolbar-scale')).toBe('')
  })

  it('纵向即使传 magnify: true 也不启用放大动效', () => {
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame')

    const { root } = mountToolbar({
      direction: 'vertical',
      magnify: true,
      items: [{ key: 'home', icon: House }]
    })

    expect(root.classList.contains('is-magnify')).toBe(false)
    root.dispatchEvent(
      Object.assign(new Event('pointermove', { bubbles: true }), { clientX: 10, clientY: 10 })
    )
    expect(rafSpy).not.toHaveBeenCalled()
    expect(
      root
        .querySelector<HTMLButtonElement>('button.u-toolbar__item')!
        .style.getPropertyValue('--u-toolbar-scale')
    ).toBe('')
  })

  it('#item 插槽接收 { item, index } 作用域', async () => {
    const receivedScopes: Array<Record<string, unknown>> = []
    const { host } = mountToolbar(
      { items: [{ key: 'home', icon: House }, '|', { key: 'edit', icon: Edit, disabled: true }] },
      {
        item: (scope: Record<string, unknown>) => {
          receivedScopes.push(scope)
          const item = scope.item as ToolbarActionItem
          return h('span', { class: 'custom-slot' }, `${item.key}:${scope.index}`)
        }
      }
    )

    await nextTick()

    expect(receivedScopes).toHaveLength(2)
    expect(receivedScopes[0]).toEqual({ item: { key: 'home', icon: House }, index: 0 })
    expect(receivedScopes[1]).toEqual({
      item: { key: 'edit', icon: Edit, disabled: true },
      index: 2
    })
    expect(host.querySelectorAll('.custom-slot').length).toBe(2)
  })
})
