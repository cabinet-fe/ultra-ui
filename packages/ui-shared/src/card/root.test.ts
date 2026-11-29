import { makeBEM } from '@veltra/utils'
import { describe, expect, it } from 'vite-plus/test'

import { resolveCardRoot } from './root'

describe('resolveCardRoot', () => {
  it('用调用方的 BEM 前缀拼类名，integrate 为 true 时带状态类', () => {
    const bem = makeBEM('um-')
    const view = resolveCardRoot(bem('card'), bem.is, {
      size: 'large',
      integrate: true,
      width: 240
    })

    expect(view.classList).toEqual(['um-card', 'um-card--large', 'is-integrate'])
    expect(view.style).toEqual({ width: '240px' })
  })

  it('integrate 未开启时状态类为空；数字字符串补单位，非数字宽度原样返回', () => {
    const bem = makeBEM('u-')
    const block = bem('card')

    expect(resolveCardRoot(block, bem.is, { size: 'default', width: '100%' })).toEqual({
      classList: ['u-card', 'u-card--default', ''],
      style: { width: '100%' }
    })
    expect(
      resolveCardRoot(block, bem.is, { size: 'small', integrate: false, width: '320' }).style
    ).toEqual({ width: '320px' })
    expect(resolveCardRoot(block, bem.is, { size: 'small' }).style.width).toBeUndefined()
  })
})
