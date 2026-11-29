import { makeBEM } from '@veltra/utils'
import { describe, expect, it } from 'vite-plus/test'

import { resolveTextView } from './view'

describe('resolveTextView', () => {
  it('缺省 as 为 content，未开启的修饰状态类为空', () => {
    const bem = makeBEM('u-')
    const view = resolveTextView(bem('text'), bem.is, {})

    expect(view.classList).toEqual(['u-text', 'is-content', '', ''])
    expect(view.style.fontSize).toBeUndefined()
    expect(view.style.textDecoration).toBeUndefined()
  })

  it('按调用方前缀拼类名，并带上角色与粗斜体', () => {
    const bem = makeBEM('um-')
    const view = resolveTextView(bem('text'), bem.is, {
      as: 'title',
      bold: true,
      italic: true,
      fontSize: 16
    })

    expect(view.classList).toEqual(['um-text', 'is-title', 'is-bold', 'is-italic'])
    expect(view.style.fontSize).toBe('16px')
  })

  it('数字字符串补 px，已带单位的字号原样返回', () => {
    const bem = makeBEM('u-')
    const block = bem('text')

    expect(resolveTextView(block, bem.is, { fontSize: '20' }).style.fontSize).toBe('20px')
    expect(resolveTextView(block, bem.is, { fontSize: '1.2em' }).style.fontSize).toBe('1.2em')
  })

  it('underline 后写，与 deleted 同时开时覆盖删除线', () => {
    const bem = makeBEM('u-')
    const block = bem('text')

    expect(resolveTextView(block, bem.is, { deleted: true }).style.textDecoration).toBe(
      'line-through'
    )
    expect(resolveTextView(block, bem.is, { underline: true }).style.textDecoration).toBe(
      'underline'
    )
    expect(
      resolveTextView(block, bem.is, { deleted: true, underline: true }).style.textDecoration
    ).toBe('underline')
  })
})
