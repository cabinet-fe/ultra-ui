import { date, Dater } from '@cat-kit/core'

export type PickerDataType = 'date' | 'timestamp' | 'string'

const DATE_FORMATS = { date: 'yyyy-MM-dd', month: 'yyyy-MM', year: 'yyyy' } as const

/** 显示格式：显式 format 优先，否则按 type 取默认模板 */
export function resolveDatePickerFormat(
  type: 'date' | 'month' | 'year' | undefined,
  format?: string
): string {
  if (format) return format
  if (type === 'month') return DATE_FORMATS.month
  if (type === 'year') return DATE_FORMATS.year
  return DATE_FORMATS.date
}

/** 时间显示格式，未指定时为时分秒 */
export function resolveTimePickerFormat(format?: string): string {
  return format ?? 'HH:mm:ss'
}

/**
 * 把选中值写成 modelValue。
 * dataType 为 date / timestamp 时忽略格式串；其余（含未指定）按字符串格式化。
 */
export function formatPickerModelValue(
  value: Dater,
  dataType: PickerDataType | undefined,
  format: string
): string | number | Date {
  if (dataType === 'date') return value.raw
  if (dataType === 'timestamp') return value.timestamp
  return value.format(format)
}

function usable(value: Dater): Dater | undefined {
  return Number.isNaN(value.timestamp) ? undefined : value
}

/**
 * 解析 date-picker 的 modelValue。
 * 仅 dataType 为 string 且提供了 valueFormat 时按模板解析，失败再回退宽松解析。
 */
export function parseDatePickerModelValue(
  value: string | number | Date | null | undefined,
  options: { dataType?: PickerDataType; valueFormat?: string }
): Dater | undefined {
  if (value == null || value === '') return undefined
  if (value instanceof Date || typeof value === 'number') return usable(date(value))
  if (options.dataType === 'string' && options.valueFormat) {
    const parsed = Dater.parse(value, options.valueFormat)
    if (!Number.isNaN(parsed.timestamp)) return parsed
  }
  return usable(date(value))
}

/**
 * 解析 time-picker 的 modelValue。
 * 字符串始终先按调用方给出的格式（valueFormat 或显示格式）解析，失败再回退。
 */
export function parseTimePickerModelValue(
  value: string | number | Date | null | undefined,
  format: string
): Dater | undefined {
  if (value == null || value === '') return undefined
  if (value instanceof Date || typeof value === 'number') return usable(date(value))
  const parsed = Dater.parse(value, format)
  if (!Number.isNaN(parsed.timestamp)) return parsed
  return usable(date(value))
}
