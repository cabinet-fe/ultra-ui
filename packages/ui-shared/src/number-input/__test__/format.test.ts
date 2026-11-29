import { describe, expect, it } from 'vite-plus/test'

import {
  applyNumberPrecision,
  canDecrease,
  canIncrease,
  clampNumberValue,
  formatNumberDisplay,
  parseNumberDisplay,
  resolveDefaultMaxPrecision,
  resolveStep,
  stepNumber
} from '../format'

describe('number-input format', () => {
  it('resolveStep 把空值和布尔步长收成 1', () => {
    expect(resolveStep(undefined)).toBe(1)
    expect(resolveStep(true)).toBe(1)
    expect(resolveStep(false)).toBe(1)
    expect(resolveStep(0.5)).toBe(0.5)
  })

  it('resolveDefaultMaxPrecision 取模型原始值与步长中更大的小数位', () => {
    expect(resolveDefaultMaxPrecision(1.25, 0.1)).toBe(2)
    expect(resolveDefaultMaxPrecision(19900, 0.25, 100)).toBe(2)
    expect(resolveDefaultMaxPrecision(undefined, 1)).toBe(0)
  })

  it('formatNumberDisplay 格式化空值、精度、货币和倍数', () => {
    expect(formatNumberDisplay(undefined, {}, 0)).toBe('')
    expect(formatNumberDisplay(0, {}, 0)).toBe('0')
    expect(formatNumberDisplay(1.2, { precision: 2 }, 0)).toBe('1.20')
    expect(formatNumberDisplay(1.239, {}, 2)).toBe('1.24')
    expect(formatNumberDisplay(1234.5, { currency: true, maxPrecision: 2 }, 0)).toBe('1,234.5')
    expect(formatNumberDisplay(19900, { multiple: 100, precision: 2 }, 0)).toBe('199.00')
  })

  it('parseNumberDisplay 去掉千分位、修正精度，非法输入回到当前值', () => {
    expect(parseNumberDisplay('', 1, {})).toBeUndefined()
    expect(parseNumberDisplay('1,234.5', undefined, { maxPrecision: 1 })).toBe(1234.5)
    expect(parseNumberDisplay('1.239', undefined, { maxPrecision: 2 })).toBe(1.24)
    expect(parseNumberDisplay('199.5', undefined, { multiple: 100, precision: 2 })).toBe(19950)
    expect(parseNumberDisplay('abc', undefined, {})).toBeUndefined()
    expect(parseNumberDisplay('abc', 19900, { multiple: 100, precision: 2 })).toBe(19900)
  })

  it('clampNumberValue 按原始值夹紧，倍数存在时再乘回去', () => {
    expect(clampNumberValue(undefined, { min: 0 })).toBeUndefined()
    expect(clampNumberValue(-1, { min: 0, max: 10 })).toBe(0)
    expect(clampNumberValue(12, { min: 0, max: 10 })).toBe(10)
    expect(clampNumberValue(1500, { min: 0, max: 10, multiple: 100 })).toBe(1000)
  })

  it('applyNumberPrecision 在聚焦时按精度修正实际值', () => {
    expect(applyNumberPrecision(1.239, { maxPrecision: 2 })).toBe(1.24)
    expect(applyNumberPrecision(123.9, { multiple: 100, maxPrecision: 2 })).toBe(124)
  })

  it('canIncrease / canDecrease 在未设边界或值为空时允许步进', () => {
    expect(canIncrease(undefined, { max: 1 })).toBe(true)
    expect(canIncrease(10, { max: 10 })).toBe(false)
    expect(canIncrease(900, { max: 10, multiple: 100 })).toBe(true)
    expect(canDecrease(undefined, { min: 0 })).toBe(true)
    expect(canDecrease(0, { min: 0 })).toBe(false)
    expect(canDecrease(100, { min: 1, multiple: 100 })).toBe(false)
  })

  it('stepNumber 按步长加减并夹紧，倍数下返回原始值供动画使用', () => {
    expect(stepNumber(1, 'increase', { step: 1 })).toEqual({ value: 2, rawFrom: 1, rawTarget: 2 })
    expect(stepNumber(1, 'decrease', { step: 1 })).toEqual({ value: 0, rawFrom: 1, rawTarget: 0 })
    expect(stepNumber(undefined, 'increase', { step: 1 })).toEqual({
      value: 1,
      rawFrom: 0,
      rawTarget: 1
    })
    expect(stepNumber(9, 'increase', { step: 5, max: 10 })).toEqual({
      value: 10,
      rawFrom: 9,
      rawTarget: 10
    })
    expect(stepNumber(900, 'increase', { step: 5, max: 10, multiple: 100 })).toEqual({
      value: 1000,
      rawFrom: 9,
      rawTarget: 10
    })
    expect(stepNumber(0.1, 'increase', { step: 0.2 })).toEqual({
      value: 0.3,
      rawFrom: 0.1,
      rawTarget: 0.3
    })
  })
})
