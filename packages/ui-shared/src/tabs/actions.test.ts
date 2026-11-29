import { describe, expect, it, vi } from 'vite-plus/test'

import {
  closeTabItem,
  isHorizontalTabsPosition,
  isTabItemClosable,
  resolveTabPanel,
  selectTabItem
} from './actions'
import type { TabItem } from './types'

const item = (patch: Partial<TabItem> = {}): TabItem => ({ key: 'a', name: 'A', ...patch })

describe('tabs actions', () => {
  it('top 与 bottom 是水平位置', () => {
    expect(isHorizontalTabsPosition('top')).toBe(true)
    expect(isHorizontalTabsPosition('bottom')).toBe(true)
    expect(isHorizontalTabsPosition('left')).toBe(false)
    expect(isHorizontalTabsPosition('right')).toBe(false)
  })

  it('禁用项不可关闭；未单独设置时沿用组件级 closable', () => {
    expect(isTabItemClosable(item({ disabled: true, closable: true }), true)).toBe(false)
    expect(isTabItemClosable(item({ closable: false }), true)).toBe(false)
    expect(isTabItemClosable(item({ closable: true }), false)).toBe(true)
    expect(isTabItemClosable(item(), true)).toBe(true)
    expect(isTabItemClosable(item(), false)).toBe(false)
  })

  it('selectTabItem 跳过禁用项，可选项写入 key 并通知 click', () => {
    const setActive = vi.fn()
    const onClick = vi.fn()
    const disabled = item({ disabled: true })

    selectTabItem(disabled, 1, setActive, onClick)
    expect(setActive).not.toHaveBeenCalled()
    expect(onClick).not.toHaveBeenCalled()

    const enabled = item({ key: 'b' })
    selectTabItem(enabled, 2, setActive, onClick)
    expect(setActive).toHaveBeenCalledWith('b')
    expect(onClick).toHaveBeenCalledWith(enabled, 2)
  })

  it('closeTabItem 跳过禁用项', () => {
    const onClose = vi.fn()
    closeTabItem(item({ disabled: true }), 0, onClose)
    expect(onClose).not.toHaveBeenCalled()

    const enabled = item({ key: 'c' })
    closeTabItem(enabled, 3, onClose)
    expect(onClose).toHaveBeenCalledWith(enabled, 3)
  })

  it('resolveTabPanel 无 key 返回 null，缺插槽返回 undefined，命中时把 key 传给插槽', () => {
    const render = vi.fn((props: { key: string }) => props.key)
    const slots = { a: render }

    expect(resolveTabPanel(undefined, slots)).toBeNull()
    expect(render).not.toHaveBeenCalled()
    expect(resolveTabPanel('', slots)).toBeNull()
    expect(resolveTabPanel('missing', slots)).toBeUndefined()
    expect(resolveTabPanel('a', slots)).toBe('a')
    expect(render).toHaveBeenCalledWith({ key: 'a' })
  })
})
