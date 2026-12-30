// @vitest-environment happy-dom

import { describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h } from 'vue'

import {
  getFieldValue,
  injectFormContext,
  isFieldModified,
  provideFormContext,
  validateField
} from '../..'

describe('getFieldValue', () => {
  it('支持单层、嵌套对象与数组下标，中间节点缺失静默返回 undefined', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const data = { name: 'a', user: { profile: { age: 20 } }, list: [{ id: 1 }] }

    expect(getFieldValue(data, 'name')).toBe('a')
    expect(getFieldValue(data, 'user.profile.age')).toBe(20)
    expect(getFieldValue(data, 'list.0.id')).toBe(1)
    expect(getFieldValue(data, 'missing.deep.key')).toBeUndefined()
    expect(getFieldValue({}, 'user.name')).toBeUndefined()
    expect(getFieldValue(undefined, 'a')).toBeUndefined()
    expect(warnSpy).not.toHaveBeenCalled()

    warnSpy.mockRestore()
  })
})

describe('validateField', () => {
  it('required 校验空值，不误拦截 0 与 false', async () => {
    expect(await validateField({ v: undefined }, 'v', { required: true })).toBe('该项不能为空')
    expect(await validateField({ v: null }, 'v', { required: '必填' })).toBe('必填')
    expect(await validateField({ v: '' }, 'v', { required: true })).toBe('该项不能为空')
    expect(await validateField({ v: [] }, 'v', { required: true })).toBe('该项不能为空')
    expect(await validateField({ v: 0 }, 'v', { required: true })).toBeUndefined()
    expect(await validateField({ v: false }, 'v', { required: true })).toBeUndefined()
    expect(await validateField({ v: '' }, 'v', { required: false })).toBeUndefined()
  })

  it('length 规则校验字符串与数组精确长度，空值跳过', async () => {
    expect(await validateField({ v: '' }, 'v', { length: 4 })).toBeUndefined()
    expect(await validateField({ v: [] }, 'v', { length: 2 })).toBeUndefined()
    expect(await validateField({ v: 'ab' }, 'v', { length: 4 })).toBe('该项长度必须等于4')
    expect(await validateField({ v: 'ab' }, 'v', { length: [4, '必须 4 位'] })).toBe('必须 4 位')
    expect(await validateField({ v: 'abcd' }, 'v', { length: 4 })).toBeUndefined()
    expect(await validateField({ v: [1, 2] }, 'v', { length: 2 })).toBeUndefined()
  })

  it('非必填字段为空串或空数组时跳过 min / max / minLen / maxLen', async () => {
    expect(await validateField({ v: '' }, 'v', { minLen: 2 })).toBeUndefined()
    expect(await validateField({ v: [] }, 'v', { minLen: 2 })).toBeUndefined()
    expect(await validateField({ v: '' }, 'v', { maxLen: 2 })).toBeUndefined()
    expect(await validateField({ v: '' }, 'v', { min: 0 })).toBeUndefined()
    expect(await validateField({ v: '' }, 'v', { max: 10 })).toBeUndefined()
    expect(await validateField({ v: 0 }, 'v', { min: 0, max: 10 })).toBeUndefined()
    expect(await validateField({ v: Number.NaN }, 'v', { min: 0 })).toBe('NaN不是一个数字')
    expect(await validateField({ v: 'abc' }, 'v', { maxLen: 2 })).toBe('该项长度必须小于等于2')
  })

  it('match 对带 g / y 标志的 RegExp 连续校验不因 lastIndex 误判', async () => {
    const re = /^abc$/g
    expect(await validateField({ v: 'abc' }, 'v', { match: re })).toBeUndefined()
    expect(await validateField({ v: 'abc' }, 'v', { match: re })).toBeUndefined()
    expect(await validateField({ v: 'xyz' }, 'v', { match: [re, '格式错'] })).toBe('格式错')
  })

  it('preset 支持常见合法 email / url / 小写 x 身份证且无回溯卡死', async () => {
    expect(await validateField({ v: 'a.b+1@gmail.com' }, 'v', { preset: 'email' })).toBeUndefined()
    expect(await validateField({ v: 'bad@' }, 'v', { preset: 'email' })).toBe('邮箱格式不正确')
    expect(await validateField({ v: 'a@' + 'a'.repeat(40) + '!' }, 'v', { preset: 'email' })).toBe(
      '邮箱格式不正确'
    )

    expect(
      await validateField({ v: 'https://example.com:8080/path?q=1' }, 'v', { preset: 'url' })
    ).toBeUndefined()
    expect(
      await validateField({ v: 'http://localhost:3000' }, 'v', { preset: 'url' })
    ).toBeUndefined()
    expect(
      await validateField({ v: 'ftp://files.example.com/a' }, 'v', { preset: 'url' })
    ).toBeUndefined()
    expect(await validateField({ v: 'not-a-url' }, 'v', { preset: 'url' })).toBe('链接格式不正确')
    expect(await validateField({ v: 'javascript:alert(1)' }, 'v', { preset: 'url' })).toBe(
      '链接格式不正确'
    )

    expect(
      await validateField({ v: '11010119900101123x' }, 'v', { preset: 'idCard' })
    ).toBeUndefined()
    expect(
      await validateField({ v: '11010119900101123X' }, 'v', { preset: 'idCard' })
    ).toBeUndefined()
  })

  it('validator 支持返回 undefined / void 表示通过', async () => {
    expect(
      await validateField({ v: 'ok' }, 'v', {
        validator: (val) => {
          if (val !== 'ok') return '错误'
        }
      })
    ).toBeUndefined()
    expect(
      await validateField({ v: 'no' }, 'v', {
        validator: async (val) => {
          if (val !== 'ok') return '异步错误'
        }
      })
    ).toBe('异步错误')
  })
})

describe('isFieldModified', () => {
  it('primitive、NaN 与 nullish 空值语义正确', () => {
    expect(isFieldModified('a', 'a')).toBe(false)
    expect(isFieldModified('a', 'b')).toBe(true)
    expect(isFieldModified(Number.NaN, Number.NaN)).toBe(false)
    expect(isFieldModified(null, undefined)).toBe(false)
    expect(isFieldModified(undefined, '')).toBe(false)
    expect(isFieldModified('', null)).toBe(false)
    expect(isFieldModified(undefined, 'x')).toBe(true)
  })

  it('Date、数组与键序不同的对象深比较正确', () => {
    expect(isFieldModified(new Date('2026-01-01'), new Date('2026-01-01'))).toBe(false)
    expect(isFieldModified(new Date('2026-01-01'), new Date('2026-01-02'))).toBe(true)
    expect(isFieldModified([1, 2], [1, 2])).toBe(false)
    expect(isFieldModified([1, 2], [1, 3])).toBe(true)
    expect(isFieldModified({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(false)
    expect(isFieldModified({ a: 1, b: 2 }, { a: 1, b: 3 })).toBe(true)
  })
})

describe('injectFormContext', () => {
  it('表单外 inForm 为 false，表单内为 true', () => {
    const host = document.createElement('div')
    let outsideInForm: boolean | undefined
    let insideInForm: boolean | undefined

    const Outside = {
      setup() {
        outsideInForm = injectFormContext().inForm
        return () => h('div')
      }
    }

    const Child = {
      setup() {
        insideInForm = injectFormContext().inForm
        return () => h('div')
      }
    }

    const Provider = {
      setup() {
        provideFormContext({
          formProps: {},
          registerField: () => {},
          unregisterField: () => {},
          handleFieldUpdate: () => {}
        })
        return () => h(Child)
      }
    }

    const app = createApp({ render: () => [h(Outside), h(Provider)] })
    app.mount(host)

    expect(outsideInForm).toBe(false)
    expect(insideInForm).toBe(true)

    app.unmount()
  })
})
