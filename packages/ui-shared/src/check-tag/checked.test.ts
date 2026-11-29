import { describe, expect, it } from 'vite-plus/test'

import { checkTagChecked } from './checked'

describe('check-tag checked', () => {
  it('modelValue 优先于 checked，都没有则未选', () => {
    expect(checkTagChecked(false, true)).toBe(false)
    expect(checkTagChecked(undefined, true)).toBe(true)
    expect(checkTagChecked(undefined, false)).toBe(false)
    expect(checkTagChecked(undefined, undefined)).toBe(false)
  })
})
