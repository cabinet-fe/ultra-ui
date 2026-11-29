import { describe, expect, it } from 'vite-plus/test'

import { radioGroupSelectedLabel } from './selection'

const items = [
  { value: 'a', label: '甲' },
  { value: 'b', label: '乙' }
]

describe('radio-group selection', () => {
  it('按当前值取选项文案', () => {
    expect(radioGroupSelectedLabel(items, 'b', 'value', 'label')).toBe('乙')
  })

  it('没有匹配项时没有文案', () => {
    expect(radioGroupSelectedLabel(items, 'c', 'value', 'label')).toBeUndefined()
  })
})
