import { describe, expect, it } from 'vite-plus/test'

import {
  createRemoteTreeLoader,
  isTreeSelectLoader,
  resolveTreeSelectLabelUpdate,
  treeSelectFilterable
} from '../logic'

describe('tree-select logic', () => {
  it('数据为函数时强制可筛选', () => {
    const load = () => []
    expect(isTreeSelectLoader(load)).toBe(true)
    expect(isTreeSelectLoader([])).toBe(false)
    expect(treeSelectFilterable(false, load)).toBe(true)
    expect(treeSelectFilterable(false, [])).toBe(false)
    expect(treeSelectFilterable(true, [])).toBe(true)
  })

  it('过期序号或查询词变化的响应不采纳，空结果规范为空数组', () => {
    const loader = createRemoteTreeLoader()
    const first = loader.start()
    const second = loader.start()

    expect(loader.accept(first, 'a', 'a', [{ id: 1 }])).toBeUndefined()
    expect(loader.isCurrent(first)).toBe(false)
    expect(loader.accept(second, 'a', 'b', [{ id: 1 }])).toBeUndefined()
    expect(loader.accept(second, 'b', 'b', null)).toEqual([])
    expect(loader.accept(second, 'b', 'b', [{ id: 2 }])).toEqual([{ id: 2 }])
  })

  it('按命中、兜底和数据未就绪决定文案', () => {
    expect(
      resolveTreeSelectLabelUpdate({ modelValue: '', dataEmpty: true, holdWhenDataEmpty: true })
    ).toEqual({ type: 'clear' })

    expect(
      resolveTreeSelectLabelUpdate({ modelValue: 'a', dataEmpty: true, holdWhenDataEmpty: true })
    ).toEqual({ type: 'hold' })

    expect(
      resolveTreeSelectLabelUpdate({
        modelValue: 'a',
        dataEmpty: true,
        holdWhenDataEmpty: false,
        fallbackText: '旧文案'
      })
    ).toEqual({ type: 'fallback' })

    expect(
      resolveTreeSelectLabelUpdate({
        modelValue: 0,
        dataEmpty: false,
        holdWhenDataEmpty: true,
        matched: { label: '零', text: '0' }
      })
    ).toEqual({ type: 'set', label: '零', text: '0' })

    expect(
      resolveTreeSelectLabelUpdate({ modelValue: 'a', dataEmpty: false, holdWhenDataEmpty: false })
    ).toEqual({ type: 'clear' })
  })
})
