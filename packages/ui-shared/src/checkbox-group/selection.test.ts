import { describe, expect, it } from 'vite-plus/test'

import {
  checkboxGroupItemLabel,
  isCheckboxGroupItemChecked,
  nextCheckboxGroupModel
} from './selection'

const items = [
  { id: 1, name: '苹果' },
  { id: 2, name: '香蕉' }
]

describe('checkbox-group selection', () => {
  it('空值或没有 model 时不算选中', () => {
    expect(isCheckboxGroupItemChecked(undefined, 'a')).toBe(false)
    expect(isCheckboxGroupItemChecked(['a'], '')).toBe(false)
    expect(isCheckboxGroupItemChecked(['a'], 0)).toBe(false)
  })

  it('model 包含该值时选中', () => {
    expect(isCheckboxGroupItemChecked(['a', 'b'], 'b')).toBe(true)
    expect(isCheckboxGroupItemChecked(['a'], 'b')).toBe(false)
  })

  it('勾选追加，取消过滤，空值不写回', () => {
    expect(nextCheckboxGroupModel(['a'], 'b', true)).toEqual(['a', 'b'])
    expect(nextCheckboxGroupModel(undefined, 'a', true)).toEqual(['a'])
    expect(nextCheckboxGroupModel(['a', 'b'], 'a', false)).toEqual(['b'])
    expect(nextCheckboxGroupModel(undefined, 'a', false)).toBeUndefined()
    expect(nextCheckboxGroupModel(['a'], '', true)).toBe(false)
    expect(nextCheckboxGroupModel(['a'], 0, true)).toBe(false)
  })

  it('按 valueKey 取已选项文案', () => {
    expect(checkboxGroupItemLabel(items, 1, 'id', 'name')).toBe('苹果')
    expect(checkboxGroupItemLabel(items, 3, 'id', 'name')).toBeUndefined()
  })
})
