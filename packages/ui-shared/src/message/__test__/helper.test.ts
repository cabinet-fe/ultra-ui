import { describe, expect, it } from 'vite-plus/test'
import type { DefineComponent } from 'vue'

import { createGetTypeIcon, getTypeColor } from '../helper'
import type { MessageTypeIcons } from '../helper'

const icons = {
  default: { name: 'default' },
  info: { name: 'info' },
  success: { name: 'success' },
  warn: { name: 'warn' },
  error: { name: 'error' }
} as MessageTypeIcons

describe('message helper', () => {
  it('把消息类型映射到图标色，并允许覆盖图标', () => {
    expect(getTypeColor('error')).toBe('danger')
    expect(getTypeColor('warn')).toBe('warning')
    expect(getTypeColor('success')).toBe('success')
    expect(getTypeColor('default')).toBe('default')

    const getTypeIcon = createGetTypeIcon(icons)
    expect(getTypeIcon('info')).toBe(icons.info)
    const custom = { name: 'Custom' } as DefineComponent
    expect(getTypeIcon('info', custom)).toBe(custom)
  })
})
