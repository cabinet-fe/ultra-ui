import { makeBEM } from '@veltra/utils'
import { describe, expect, it } from 'vite-plus/test'

import { badgeSupClassList, resolveBadgeValue } from '../badge-state'

describe('resolveBadgeValue', () => {
  it('dot 忽略 value，展示空文本', () => {
    expect(resolveBadgeValue({ dot: true, value: 8, max: 99 })).toBe('')
  })

  it('数字超过 max 时封顶为 max+', () => {
    expect(resolveBadgeValue({ value: 200, max: 99 })).toBe('99+')
    expect(resolveBadgeValue({ value: 8, max: 99 })).toBe(8)
  })

  it('非数字 value 原样返回，max 缺失时不封顶', () => {
    expect(resolveBadgeValue({ value: 'new', max: 99 })).toBe('new')
    expect(resolveBadgeValue({ value: 200 })).toBe(200)
  })
})

describe('badgeSupClassList', () => {
  it('按 BEM 前缀拼角标元素、语义色、尺寸和圆点', () => {
    const desktop = makeBEM('u-')
    expect(
      badgeSupClassList(desktop('badge'), desktop, { type: 'primary', dot: true }, 'small')
    ).toEqual(['u-badge__sup', 'u-badge--color-primary', 'u-badge--small', 'is-dot'])

    const mobile = makeBEM('um-')
    expect(badgeSupClassList(mobile('badge'), mobile, {}, 'default')).toEqual([
      'um-badge__sup',
      undefined,
      'um-badge--default',
      ''
    ])
  })
})
