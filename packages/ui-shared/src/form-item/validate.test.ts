import { describe, expect, it } from 'vite-plus/test'

import { validateField } from './validate'

describe('validateField', () => {
  it('没有规则时通过', async () => {
    expect(await validateField({ name: '' }, 'name', undefined as any)).toBeUndefined()
  })

  it('required 先于其它规则，空字符串、空数组和 null 失败', async () => {
    let called = false
    const rules = {
      required: true as const,
      validator: () => {
        called = true
        return '不应执行'
      }
    }

    expect(await validateField({ name: '' }, 'name', rules)).toBe('该项不能为空')
    expect(await validateField({ name: [] }, 'name', { required: '请填写' })).toBe('请填写')
    expect(await validateField({ name: null }, 'name', { required: true })).toBe('该项不能为空')
    expect(called).toBe(false)
  })

  it('required 为 false 或值为 0 时不报必填', async () => {
    expect(await validateField({ n: 0 }, 'n', { required: true })).toBeUndefined()
    expect(await validateField({ name: '' }, 'name', { required: false })).toBeUndefined()
  })

  it('min / max 校验数字并使用自定义文案', async () => {
    expect(await validateField({ n: 1 }, 'n', { min: [2, '至少 2'] })).toBe('至少 2')
    expect(await validateField({ n: 3 }, 'n', { max: 2 })).toBe('该项必须小于等于2')
    expect(await validateField({ n: 'x' }, 'n', { min: 1 })).toBe('x不是一个数字')
    expect(await validateField({ n: null }, 'n', { min: 1 })).toBeUndefined()
  })

  it('minLen / maxLen 只接受字符串和数组', async () => {
    expect(await validateField({ s: 'ab' }, 's', { minLen: 3 })).toBe('该项长度必须大于等于3')
    expect(await validateField({ s: [1, 2, 3] }, 's', { maxLen: [2, '太长'] })).toBe('太长')
    expect(await validateField({ s: 1 }, 's', { minLen: 1 })).toBe('1不是一个字符串或数组')
  })

  it('match 支持字符串正则，preset 校验邮箱和手机号', async () => {
    expect(await validateField({ s: 'abc' }, 's', { match: '^a+$' })).toBe('该项不匹配正则:/^a+$/')
    expect(await validateField({ s: 'aa' }, 's', { match: '^a+$' })).toBeUndefined()
    expect(await validateField({ s: 'a@b' }, 's', { preset: 'email' })).toBe('邮箱格式不正确')
    expect(await validateField({ s: 'user@example.com' }, 's', { preset: 'email' })).toBeUndefined()
    expect(await validateField({ s: '123' }, 's', { preset: 'phone' })).toBe('手机号格式不正确')
    expect(await validateField({ s: '13800138000' }, 's', { preset: 'phone' })).toBeUndefined()
  })

  it('普通规则通过后才执行自定义校验', async () => {
    expect(
      await validateField({ name: 'ab' }, 'name', {
        minLen: 1,
        validator: async (value) => (value === 'ab' ? '重复' : '')
      })
    ).toBe('重复')
  })
})
