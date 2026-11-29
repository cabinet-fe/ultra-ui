import type { TabItem, TabsPosition } from './types'

export function isHorizontalTabsPosition(position: TabsPosition): boolean {
  return position === 'top' || position === 'bottom'
}

/** 禁用项不显示关闭按钮；单项未设置时沿用组件级 closable。 */
export function isTabItemClosable(item: TabItem, closable: boolean): boolean {
  if (item.disabled) return false
  return item.closable ?? closable
}

/** 禁用项不切换。可选项写入当前 key，并通知 click。 */
export function selectTabItem(
  item: TabItem,
  index: number,
  setActive: (key: string) => void,
  onClick: (item: TabItem, index: number) => void
): void {
  if (item.disabled) return
  setActive(item.key)
  onClick(item, index)
}

/** 禁用项不发出 close。 */
export function closeTabItem(
  item: TabItem,
  index: number,
  onClose: (item: TabItem, index: number) => void
): void {
  if (item.disabled) return
  onClose(item, index)
}

/**
 * 按当前 key 取面板插槽。无 key 时为 null；有 key 但没有对应插槽时为 undefined。
 */
export function resolveTabPanel<T>(
  key: string | undefined,
  slots: Record<string, ((props: { key: string }) => T) | undefined>
): T | null | undefined {
  if (!key) return null
  return slots[key]?.({ key })
}
