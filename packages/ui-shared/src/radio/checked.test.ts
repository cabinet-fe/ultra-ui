import { describe, expect, it } from 'vite-plus/test'

import { isRadioChecked } from './checked'

describe('radio checked', () => {
  it('model 与选项值相同为选中', () => {
    expect(isRadioChecked('a', 'a')).toBe(true)
    expect(isRadioChecked(1, 1)).toBe(true)
  })

  it('值不同不算选中', () => {
    expect(isRadioChecked('a', 'b')).toBe(false)
    expect(isRadioChecked(undefined, 'a')).toBe(false)
    expect(isRadioChecked(undefined, undefined)).toBe(true)
  })
})
