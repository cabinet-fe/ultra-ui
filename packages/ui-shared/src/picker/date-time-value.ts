import { date, Dater } from '@cat-kit/core'

export type DateValueType = 'string' | 'date' | 'timestamp'

export interface FormatDateValueOptions {
  dataType?: DateValueType
  format: string
}

export interface TimeValueItem {
  value: number
  disabled: boolean
}

/** 将外部绑定的日期/时间值解析为 Dater，空值或非法值返回 undefined */
export function parseDateValue(
  val: string | number | Date | undefined,
  format: string
): Dater | undefined {
  if (val == null || val === '') return undefined
  if (val instanceof Date || typeof val === 'number') {
    const d = date(val)
    return isNaN(d.timestamp) ? undefined : d
  }
  const parsed = Dater.parse(val, format)
  if (!isNaN(parsed.timestamp)) return parsed
  const fallback = date(val)
  return isNaN(fallback.timestamp) ? undefined : fallback
}

/** 按目标数据类型与格式串将 Dater 格式化为绑定值 */
export function formatDateValue(d: Dater, options: FormatDateValueOptions): string | number | Date {
  if (options.dataType === 'date') return d.raw
  if (options.dataType === 'timestamp') return d.timestamp
  return d.format(options.format)
}

/** 构建时/分/秒选项序列并标记禁用项 */
export function buildTimeValues(count: number, disabled: Set<number>): TimeValueItem[] {
  return Array.from({ length: count }, (_, value) => ({ value, disabled: disabled.has(value) }))
}
