import { date, Dater } from '@cat-kit/core'
import { describe, expect, it } from 'vite-plus/test'

import {
  formatPickerModelValue,
  parseDatePickerModelValue,
  resolveDatePickerFormat
} from '../../date-picker/index.ts'
import { parseTimePickerModelValue, resolveTimePickerFormat } from '../../time-picker/index.ts'

describe('date/time model value', () => {
  it('resolves display formats from desktop defaults', () => {
    expect(resolveDatePickerFormat('date')).toBe('yyyy-MM-dd')
    expect(resolveDatePickerFormat('month')).toBe('yyyy-MM')
    expect(resolveDatePickerFormat('year')).toBe('yyyy')
    expect(resolveDatePickerFormat(undefined)).toBe('yyyy-MM-dd')
    expect(resolveDatePickerFormat('month', 'yyyy年MM月')).toBe('yyyy年MM月')
    expect(resolveTimePickerFormat()).toBe('HH:mm:ss')
    expect(resolveTimePickerFormat('HH:mm')).toBe('HH:mm')
  })

  it('formats modelValue by dataType and ignores format for date and timestamp', () => {
    const value = date('2024-05-01')
    expect(formatPickerModelValue(value, 'date', 'yyyy/MM/dd')).toBe(value.raw)
    expect(formatPickerModelValue(value, 'timestamp', 'yyyy/MM/dd')).toBe(value.timestamp)
    expect(formatPickerModelValue(value, 'string', 'yyyy/MM/dd')).toBe('2024/05/01')
    expect(formatPickerModelValue(value, undefined, 'yyyy-MM-dd')).toBe('2024-05-01')
  })

  it('parses empty values as undefined', () => {
    expect(parseDatePickerModelValue(undefined, { dataType: 'string' })).toBeUndefined()
    expect(parseDatePickerModelValue(null, { dataType: 'string' })).toBeUndefined()
    expect(
      parseDatePickerModelValue('', { dataType: 'string', valueFormat: 'yyyyMMdd' })
    ).toBeUndefined()
    expect(parseTimePickerModelValue('', 'HH:mm:ss')).toBeUndefined()
  })

  it('parses Date and timestamp without using valueFormat', () => {
    const native = new Date(2024, 4, 15)
    expect(
      parseDatePickerModelValue(native, { dataType: 'string', valueFormat: 'yyyyMMdd' })?.format(
        'yyyy-MM-dd'
      )
    ).toBe('2024-05-15')
    const stamp = date('2024-06-20').timestamp
    expect(parseDatePickerModelValue(stamp, { dataType: 'timestamp' })?.format('yyyy-MM-dd')).toBe(
      '2024-06-20'
    )
  })

  it('parses a date string with valueFormat only when dataType is string', () => {
    expect(
      parseDatePickerModelValue('20240725', {
        dataType: 'string',
        valueFormat: 'yyyyMMdd'
      })?.format('yyyy-MM-dd')
    ).toBe('2024-07-25')
    expect(
      parseDatePickerModelValue('2024-07-25', {
        dataType: 'date',
        valueFormat: 'yyyyMMdd'
      })?.format('yyyy-MM-dd')
    ).toBe('2024-07-25')
    expect(
      parseDatePickerModelValue('2024-08-01', { dataType: 'string' })?.format('yyyy-MM-dd')
    ).toBe('2024-08-01')
  })

  it('drops strings that cannot be parsed', () => {
    expect(
      parseDatePickerModelValue('bad-fmt', { dataType: 'string', valueFormat: 'yyyyMMdd' })
    ).toBeUndefined()
    expect(parseDatePickerModelValue('nope', { dataType: 'string' })).toBeUndefined()
    expect(parseDatePickerModelValue(Number.NaN, { dataType: 'date' })).toBeUndefined()
  })

  it('parses time strings with the caller format before falling back', () => {
    expect(parseTimePickerModelValue('13:05:09', 'HH:mm:ss')?.format('HH:mm:ss')).toBe('13:05:09')
    expect(parseTimePickerModelValue('bad', 'HH:mm:ss')).toBeUndefined()
    const native = new Date(2024, 4, 15, 8, 30, 0)
    expect(parseTimePickerModelValue(native, 'HH:mm:ss')?.format('HH:mm:ss')).toBe('08:30:00')
  })

  it('round-trips a formatted time string when dataType is string', () => {
    const parsed = Dater.parse('09:08:07', 'HH:mm:ss')
    expect(formatPickerModelValue(parsed, 'string', 'HH:mm')).toBe('09:08')
    expect(formatPickerModelValue(parsed, 'date', 'HH:mm:ss')).toBe(parsed.raw)
  })
})
