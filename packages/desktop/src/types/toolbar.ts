import type { ComponentProps } from '@veltra/utils'
import type { Component } from 'vue'

export type ToolbarDirection = 'horizontal' | 'vertical'

export interface ToolbarActionItem {
  key: string
  icon?: Component
  label?: string
  tip?: string
  disabled?: boolean
}

export type ToolbarEntry = ToolbarActionItem | '|'

export interface ToolbarProps extends ComponentProps {
  items?: ToolbarEntry[]
  direction?: ToolbarDirection
  shadow?: boolean
  magnify?: boolean
}

export interface ToolbarEmits {
  (e: 'click', item: ToolbarActionItem, event: MouseEvent): void
}
