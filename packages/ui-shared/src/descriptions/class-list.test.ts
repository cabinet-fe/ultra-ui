import { makeBEM } from '@veltra/utils'
import { describe, expect, it } from 'vite-plus/test'

import { resolveDescriptionsClassList } from './class-list'

describe('resolveDescriptionsClassList', () => {
  it('缺省 layout 与 size，未开边框时状态类为空', () => {
    const bem = makeBEM('u-')

    expect(resolveDescriptionsClassList(bem('descriptions'), bem.is, {})).toEqual([
      'u-descriptions',
      'u-descriptions--horizontal',
      'u-descriptions--default',
      ''
    ])
  })

  it('按调用方前缀拼修饰类，border 为 true 时带状态类', () => {
    const bem = makeBEM('um-')

    expect(
      resolveDescriptionsClassList(
        bem('descriptions'),
        bem.is,
        { layout: 'vertical', border: true },
        'large'
      )
    ).toEqual([
      'um-descriptions',
      'um-descriptions--vertical',
      'um-descriptions--large',
      'is-bordered'
    ])
  })
})
