import { $n, n } from '@cat-kit/core'

import type { NumberInputBaseProps } from './types'

export interface NumberEngineOptions extends Pick<
  NumberInputBaseProps,
  'currency' | 'precision' | 'minPrecision' | 'maxPrecision' | 'multiple' | 'min' | 'max' | 'step'
> {}

export interface NumberStepResult {
  /** 写入 model 的实际值（已乘倍数、已夹紧） */
  value: number
  /** 步进前的原始值（有倍数时已除去倍数） */
  rawFrom: number
  /** 步进后的原始值（有倍数时已除去倍数） */
  rawTarget: number
}

export function resolveStep(step: boolean | number | undefined): number {
  if (step === undefined) return 1
  return typeof step === 'boolean' ? 1 : step
}

/** 未指定 maxPrecision 时，用当前模型值与步长的小数位数做回退 */
export function resolveDefaultMaxPrecision(
  value: number | undefined,
  step: number,
  multiple?: number
): number {
  const raw = multiple && value !== undefined ? $n.div(value, multiple) : value
  return Math.max(String(raw).split('.')[1]?.length ?? 0, String(step).split('.')[1]?.length ?? 0)
}

/** 实际值转展示用原始值。倍数为 0 或未传时保持原值，与组件里对 multiple 的真值判断一致 */
function toDisplayValue(value: number, multiple?: number): number {
  return multiple ? $n.div(value, multiple) : value
}

/** 展示用原始值转实际值 */
export function toStoredValue(raw: number, multiple?: number): number {
  return multiple ? $n.mul(raw, multiple) : raw
}

/**
 * 把实际值格式化成输入框展示字符串。
 * `fallbackMaxPrecision` 只在未传 maxPrecision 时使用，应按当前模型值计算，而不是按正在格式化的这一帧。
 */
export function formatNumberDisplay(
  value: number | undefined,
  options: NumberEngineOptions,
  fallbackMaxPrecision: number
): string {
  if (!value && value !== 0) return ''

  const { currency, precision, minPrecision, multiple } = options
  const maxPrecision = options.maxPrecision ?? fallbackMaxPrecision
  const displayValue = toDisplayValue(value, multiple)

  return currency
    ? n(displayValue).currency('CNY', { precision, minPrecision, maxPrecision })
    : n(displayValue).fixed(precision ?? { minPrecision, maxPrecision })
}

export function parseNumberDisplay(
  input: string,
  current: number | undefined,
  options: NumberEngineOptions
): number | undefined {
  if (!input) return undefined

  const parsed = +input.replace(/,/g, '')
  const { multiple, precision, maxPrecision, minPrecision } = options

  let raw: number
  if (Number.isNaN(parsed)) {
    if (current === undefined) return undefined
    raw = toDisplayValue(current, multiple)
  } else {
    raw = parsed
  }

  const fixed = +n(raw).fixed(precision ?? { minPrecision, maxPrecision })
  return toStoredValue(fixed, multiple)
}

export function clampNumberValue<T extends number | undefined>(
  value: T,
  options: NumberEngineOptions
): T {
  if (value === undefined) return value

  const { min, max, multiple } = options
  if (multiple) {
    const raw = $n.div(value, multiple)
    let next = raw
    if (min !== undefined && raw < min) next = min
    if (max !== undefined && raw > max) next = max
    return $n.mul(next, multiple) as T
  }

  if (min !== undefined && value < min) return min as T
  if (max !== undefined && value > max) return max as T
  return value
}

export function applyNumberPrecision(value: number, options: NumberEngineOptions): number {
  const { multiple, precision, maxPrecision, minPrecision } = options
  if (multiple) {
    const raw = $n.div(value, multiple)
    const fixed = +n(raw).fixed(precision ?? { maxPrecision, minPrecision })
    return $n.mul(fixed, multiple)
  }
  return +n(value).fixed(precision ?? { maxPrecision, minPrecision })
}

export function canIncrease(value: number | undefined, options: NumberEngineOptions): boolean {
  const { max, multiple } = options
  if (max === undefined || value === undefined) return true
  return toDisplayValue(value, multiple) < max
}

export function canDecrease(value: number | undefined, options: NumberEngineOptions): boolean {
  const { min, multiple } = options
  if (min === undefined || value === undefined) return true
  return toDisplayValue(value, multiple) > min
}

export function stepNumber(
  current: number | undefined,
  direction: 'increase' | 'decrease',
  options: NumberEngineOptions
): NumberStepResult {
  const step = resolveStep(options.step)
  const { multiple } = options
  const currentValue = current ?? 0
  const nextRaw = (raw: number) =>
    direction === 'increase' ? $n.plus(raw, step) : $n.minus(raw, step)

  if (multiple) {
    const rawFrom = $n.div(currentValue, multiple)
    const value = clampNumberValue($n.mul(nextRaw(rawFrom), multiple), options)
    return { value, rawFrom, rawTarget: $n.div(value, multiple) }
  }

  const value = clampNumberValue(nextRaw(currentValue), options)
  return { value, rawFrom: currentValue, rawTarget: value }
}
