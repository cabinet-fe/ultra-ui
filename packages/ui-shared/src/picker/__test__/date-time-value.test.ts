import { date } from '@cat-kit/core'
import { describe, expect, it } from 'vite-plus/test'

import { buildTimeValues, formatDateValue, parseDateValue } from '../date-time-value'

describe('parseDateValue', () => {
  it('空值与非法值返回 undefined', () => {
    expect(parseDateValue(undefined, 'yyyy-MM-dd')).toBeUndefined()
    expect(parseDateValue('', 'yyyy-MM-dd')).toBeUndefined()
    expect(parseDateValue(Number.NaN, 'yyyy-MM-dd')).toBeUndefined()
    expect(parseDateValue(new Date('invalid'), 'yyyy-MM-dd')).toBeUndefined()
    expect(parseDateValue('not-a-date', 'yyyy-MM-dd')).toBeUndefined()
  })

  it('支持 Date 实例与毫秒时间戳（含 0）', () => {
    const raw = new Date(2026, 4, 10, 8, 30, 15)
    const fromDate = parseDateValue(raw, 'yyyy-MM-dd')
    expect(fromDate?.timestamp).toBe(raw.getTime())

    const fromTs = parseDateValue(raw.getTime(), 'yyyy-MM-dd')
    expect(fromTs?.timestamp).toBe(raw.getTime())

    const epoch = parseDateValue(0, 'yyyy-MM-dd')
    expect(epoch?.timestamp).toBe(0)
  })

  it('字符串优先按指定 format 解析，失败时以 date() 兜底', () => {
    const time = parseDateValue('14:30:05', 'HH:mm:ss')
    expect(time).toBeDefined()
    expect(time!.hours).toBe(14)
    expect(time!.minutes).toBe(30)
    expect(time!.seconds).toBe(5)

    const formatted = parseDateValue('2026/05/10', 'yyyy/MM/dd')
    expect(formatted?.format('yyyy-MM-dd')).toBe('2026-05-10')

    // 与指定格式不匹配时走 date() 兜底解析 ISO 字符串
    const fallback = parseDateValue('2026-05-10', 'yyyy/MM/dd')
    expect(fallback?.format('yyyy-MM-dd')).toBe('2026-05-10')
  })
})

describe('formatDateValue', () => {
  const sample = date(new Date(2026, 4, 10, 9, 5, 3))

  it('按 dataType 输出 string / date / timestamp', () => {
    expect(formatDateValue(sample, { format: 'yyyy-MM-dd' })).toBe('2026-05-10')
    expect(formatDateValue(sample, { dataType: 'string', format: 'HH:mm:ss' })).toBe('09:05:03')

    const raw = formatDateValue(sample, { dataType: 'date', format: 'yyyy-MM-dd' })
    expect(raw).toBeInstanceOf(Date)
    expect((raw as Date).getTime()).toBe(sample.timestamp)

    const ts = formatDateValue(sample, { dataType: 'timestamp', format: 'yyyy-MM-dd' })
    expect(ts).toBe(sample.timestamp)
  })
})

describe('buildTimeValues', () => {
  it('构建连续值序列并标记禁用集合中的项', () => {
    const items = buildTimeValues(6, new Set([0, 2, 5]))
    expect(items).toEqual([
      { value: 0, disabled: true },
      { value: 1, disabled: false },
      { value: 2, disabled: true },
      { value: 3, disabled: false },
      { value: 4, disabled: false },
      { value: 5, disabled: true }
    ])
  })
})
