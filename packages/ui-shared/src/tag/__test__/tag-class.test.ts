import { makeBEM } from '@veltra/utils'
import { describe, expect, it } from 'vite-plus/test'

import { tagClassList } from '../tag-class'

describe('tagClassList', () => {
  it('按 BEM 前缀拼尺寸、语义色、round 和 dark', () => {
    const bem = makeBEM('u-')

    expect(
      tagClassList(bem('tag'), bem, { type: 'success', round: true, dark: true }, 'small')
    ).toEqual(['u-tag', 'u-tag--small', 'u-tag--color-success', 'is-round', 'is-dark'])
  })

  it('不传 type 且状态为 false 时不带语义色和状态类', () => {
    const bem = makeBEM('um-')

    expect(tagClassList(bem('tag'), bem, {}, 'default')).toEqual([
      'um-tag',
      'um-tag--default',
      undefined,
      '',
      ''
    ])
  })
})
