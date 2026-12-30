import { isDate } from '@cat-kit/core'

import type { PresetRule, Undef, ValidateRule } from '../types'

/** 按点路径读取字段值（如 'a.b'、'items.0.name'）；中间段缺失静默返回 undefined */
export function getFieldValue(target: Record<string, any> | undefined | null, field: string): any {
  if (!target || !field) return undefined
  if (!field.includes('.')) return target[field]

  let current: any = target
  for (const segment of field.split('.')) {
    if (current == null || typeof current !== 'object') return undefined
    current = current[segment]
  }
  return current
}

function isDeepEqual(a: unknown, b: unknown, seen = new WeakMap<object, object>()): boolean {
  if (Object.is(a, b)) return true
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false
  if (isDate(a) || isDate(b)) return isDate(a) && isDate(b) && Object.is(a.getTime(), b.getTime())

  if (Array.isArray(a) || Array.isArray(b)) {
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((v, i) => isDeepEqual(v, b[i], seen))
    )
  }

  if (seen.get(a) === b) return true
  seen.set(a, b)

  const aObj = a as Record<string, unknown>
  const bObj = b as Record<string, unknown>
  const keys = Object.keys(aObj)
  return (
    keys.length === Object.keys(bObj).length &&
    keys.every((k) => Object.hasOwn(bObj, k) && isDeepEqual(aObj[k], bObj[k], seen))
  )
}

export function isFieldModified(current: unknown, initial: unknown): boolean {
  if (Object.is(current, initial)) return false
  const isNullish = (v: unknown) => v === null || v === undefined || v === ''
  if (isNullish(current) && isNullish(initial)) return false
  if (
    (current !== null && typeof current === 'object') ||
    (initial !== null && typeof initial === 'object')
  ) {
    return !isDeepEqual(current, initial)
  }
  return true
}

const isBlank = (v: unknown) =>
  v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)

const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/
const PHONE_RE = /^\d{11}$/
const NUM_RE = /^\d+$/
const ID_CARD_RE = /^(\d{6})(\d{4})(\d{2})(\d{2})(\d{3})([\dXx])$/

const presetRules: Record<PresetRule, (v: string) => Undef<string>> = {
  email: (v) => (EMAIL_RE.test(v) ? undefined : '邮箱格式不正确'),
  phone: (v) => (PHONE_RE.test(v) ? undefined : '手机号格式不正确'),
  num: (v) => (NUM_RE.test(v) ? undefined : '数字格式不正确'),
  idCard: (v) => (ID_CARD_RE.test(v) ? undefined : '身份证格式不正确'),
  url(v) {
    try {
      const { protocol, hostname } = new URL(v)
      const okProtocol = protocol === 'http:' || protocol === 'https:' || protocol === 'ftp:'
      const okHost = hostname === 'localhost' || hostname.includes('.') || hostname.startsWith('[')
      if (okProtocol && okHost) return
    } catch {}
    return '链接格式不正确'
  }
}

const unpack = <T>(rule: T | [T, string], fallback: (v: T) => string): [T, string] =>
  Array.isArray(rule) ? rule : [rule, fallback(rule)]

const checkLen = (
  value: any,
  rule: number | [number, string] | undefined,
  fail: (len: number, target: number) => boolean,
  fallback: (n: number) => string
): Undef<string> => {
  if (isBlank(value) || rule === undefined) return
  if (!Array.isArray(value) && typeof value !== 'string') return `${value}不是一个字符串或数组`
  const [target, msg] = unpack(rule, fallback)
  return fail(value.length, target) ? msg : undefined
}

const checkNum = (
  value: any,
  rule: number | [number, string] | undefined,
  fail: (val: number, target: number) => boolean,
  fallback: (n: number) => string
): Undef<string> => {
  if (isBlank(value) || rule === undefined) return
  if (typeof value !== 'number' || Number.isNaN(value)) return `${value}不是一个数字`
  const [target, msg] = unpack(rule, fallback)
  return fail(value, target) ? msg : undefined
}

const ruleTypes = {
  required(value: any, required: ValidateRule['required']): Undef<string> {
    if (required !== false && isBlank(value)) {
      return typeof required === 'string' ? required : '该项不能为空'
    }
  },
  length: (v: any, r: ValidateRule['length']) =>
    checkLen(
      v,
      r,
      (l, t) => l !== t,
      (n) => `该项长度必须等于${n}`
    ),
  minLen: (v: any, r: ValidateRule['minLen']) =>
    checkLen(
      v,
      r,
      (l, t) => l < t,
      (n) => `该项长度必须大于等于${n}`
    ),
  maxLen: (v: any, r: ValidateRule['maxLen']) =>
    checkLen(
      v,
      r,
      (l, t) => l > t,
      (n) => `该项长度必须小于等于${n}`
    ),
  min: (v: any, r: ValidateRule['min']) =>
    checkNum(
      v,
      r,
      (val, t) => val < t,
      (n) => `该项必须大于等于${n}`
    ),
  max: (v: any, r: ValidateRule['max']) =>
    checkNum(
      v,
      r,
      (val, t) => val > t,
      (n) => `该项必须小于等于${n}`
    ),
  match(value: any, rule: ValidateRule['match']): Undef<string> {
    if (isBlank(value) || !rule) return
    const [raw, customMsg] = Array.isArray(rule) ? rule : [rule, undefined]
    const re = typeof raw === 'string' ? (raw ? new RegExp(raw) : undefined) : raw
    if (!re) return
    if (typeof value !== 'string') return `${value}不是一个字符串`
    if (re.global || re.sticky) re.lastIndex = 0
    return re.test(value) ? undefined : (customMsg ?? `该项不匹配正则:${re}`)
  },
  preset(value: any, rule: ValidateRule['preset']): Undef<string> {
    if (isBlank(value) || !rule) return
    if (typeof value !== 'string') return `${value}不是一个字符串`
    return presetRules[rule]?.(value)
  }
}

export async function validateField(
  formData: Record<string, any>,
  field: string,
  rules: ValidateRule
): Promise<Undef<string>> {
  if (!rules) return
  const value = getFieldValue(formData, field)
  const { validator, required, ...rest } = rules

  if (required) {
    const err = ruleTypes.required(value, required)
    if (err) return err
  }

  for (const key in rest) {
    const fn = ruleTypes[key as keyof typeof ruleTypes]
    if (!fn) continue
    const err = fn(value, rest[key as keyof typeof rest] as never)
    if (err) return err
  }

  if (validator) {
    const err = await validator(value, formData)
    if (err) return err
  }
}
