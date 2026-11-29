import type { ColorType } from '@veltra/utils'
import type { DefineComponent } from 'vue'

import type { MessageType } from './types'

export type MessageTypeIcons = Record<MessageType, DefineComponent>

const typeColors = { error: 'danger', warn: 'warning' }

export function getTypeColor(type: MessageType): ColorType {
  return typeColors[type] ?? type
}

/** 图标组件由调用端传入：ui-shared 不依赖 @veltra/icons。 */
export function createGetTypeIcon(icons: MessageTypeIcons) {
  return (type: MessageType, icon?: DefineComponent) => (icon ?? icons[type]) as DefineComponent
}
