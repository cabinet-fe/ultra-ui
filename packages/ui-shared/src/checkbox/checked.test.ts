import { describe, expect, it } from 'vite-plus/test'

import { isCheckboxChecked, nextCheckboxChecked } from './checked'

function click(checked: boolean) {
  return { target: { checked } } as MouseEvent
}

describe('checkbox checked', () => {
  it('只读时不产生新的选中值', () => {
    expect(nextCheckboxChecked(click(true), true)).toBeUndefined()
  })

  it('可编辑时取原生 checked', () => {
    expect(nextCheckboxChecked(click(true), false)).toBe(true)
    expect(nextCheckboxChecked(click(false), false)).toBe(false)
  })

  it('勾选或半选都视为选中', () => {
    expect(isCheckboxChecked(true, false)).toBe(true)
    expect(isCheckboxChecked(false, true)).toBe(true)
    expect(isCheckboxChecked(undefined, true)).toBe(true)
    expect(isCheckboxChecked(false, false)).toBe(false)
    expect(isCheckboxChecked(undefined, undefined)).toBe(false)
  })
})
