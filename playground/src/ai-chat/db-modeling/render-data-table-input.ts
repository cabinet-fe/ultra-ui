/**
 * `renderDataTable` 入参校验与列解析纯函数（无 Vue / fetch 依赖，供工具 execute 与测试使用）。
 * 入参为纯 JSON 表格结构：summary + 可选 columns + rows（标量值对象数组），不解析 Markdown。
 */

export const DATA_TABLE_ALIGNS = ['left', 'center', 'right'] as const
export type DataTableAlign = (typeof DATA_TABLE_ALIGNS)[number]

export type DataTableScalar = string | number | boolean | null

export interface DataTableColumnInput {
  key: string
  label?: string
  align?: DataTableAlign
  width?: number
}

export type DataTableRow = Record<string, DataTableScalar>

export interface RenderDataTableInput {
  summary: string
  columns?: DataTableColumnInput[]
  rows: DataTableRow[]
}

export interface ResolvedDataTableColumn {
  key: string
  label: string
  align: DataTableAlign
  width?: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isScalar(value: unknown): value is DataTableScalar {
  return (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'boolean' ||
    (typeof value === 'number' && Number.isFinite(value))
  )
}

/** 校验工具入参；失败抛中文错误信息（由工具 execute 抛给模型自行修正） */
export function validateRenderDataTableInput(
  input: unknown
): { ok: true; value: RenderDataTableInput } | { ok: false; error: string } {
  if (!isRecord(input)) return { ok: false, error: '入参必须是 JSON 对象' }
  if (typeof input.summary !== 'string' || input.summary.trim() === '') {
    return { ok: false, error: 'summary 必须是非空字符串' }
  }
  if (!Array.isArray(input.rows)) return { ok: false, error: 'rows 必须是数组' }

  let columns: DataTableColumnInput[] | undefined
  if (input.columns !== undefined) {
    if (!Array.isArray(input.columns)) return { ok: false, error: 'columns 必须是数组' }
    const parsedColumns: DataTableColumnInput[] = []
    const seenKeys = new Set<string>()
    for (const [index, raw] of input.columns.entries()) {
      const at = `columns[${index}]`
      if (!isRecord(raw)) return { ok: false, error: `${at} 必须是 JSON 对象` }
      if (typeof raw.key !== 'string' || raw.key.trim() === '') {
        return { ok: false, error: `${at}.key 必须是非空字符串` }
      }
      const key = raw.key.trim()
      if (seenKeys.has(key)) return { ok: false, error: `${at}.key 重复：${key}` }
      seenKeys.add(key)
      if (raw.label !== undefined && typeof raw.label !== 'string') {
        return { ok: false, error: `${at}.label 必须是字符串` }
      }
      if (
        raw.align !== undefined &&
        (typeof raw.align !== 'string' || !DATA_TABLE_ALIGNS.includes(raw.align as DataTableAlign))
      ) {
        return { ok: false, error: `${at}.align 必须是 ${DATA_TABLE_ALIGNS.join(' / ')} 之一` }
      }
      if (
        raw.width !== undefined &&
        (typeof raw.width !== 'number' || !Number.isFinite(raw.width) || raw.width <= 0)
      ) {
        return { ok: false, error: `${at}.width 必须是正数` }
      }
      const column: DataTableColumnInput = { key }
      if (raw.label !== undefined) column.label = raw.label
      if (raw.align !== undefined) column.align = raw.align as DataTableAlign
      if (raw.width !== undefined) column.width = raw.width
      parsedColumns.push(column)
    }
    if (parsedColumns.length > 0) columns = parsedColumns
  }

  const rows: DataTableRow[] = []
  for (const [index, rawRow] of input.rows.entries()) {
    if (!isRecord(rawRow)) return { ok: false, error: `rows[${index}] 必须是 JSON 对象` }
    const row: DataTableRow = {}
    for (const [key, value] of Object.entries(rawRow)) {
      if (!isScalar(value)) {
        return {
          ok: false,
          error: `rows[${index}].${key} 必须是标量（string / number / boolean / null）`
        }
      }
      row[key] = value
    }
    rows.push(row)
  }

  const value: RenderDataTableInput = { summary: input.summary.trim(), rows }
  if (columns) value.columns = columns
  return { ok: true, value }
}

function inferColumns(rows: DataTableRow[]): DataTableColumnInput[] {
  const keys: string[] = []
  const seen = new Set<string>()
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (seen.has(key)) continue
      seen.add(key)
      keys.push(key)
    }
  }
  return keys.map((key) => ({ key }))
}

function inferAlign(rows: DataTableRow[], key: string): DataTableAlign {
  let hasNumber = false
  for (const row of rows) {
    const value = row[key]
    if (value === null || value === undefined) continue
    if (typeof value === 'number') hasNumber = true
    else return 'left'
  }
  return hasNumber ? 'right' : 'left'
}

/** 列缺省从 rows 键推导；数值列缺省右对齐，未指定 width 交给表格按容器均分 */
export function resolveDataTableColumns(input: RenderDataTableInput): ResolvedDataTableColumn[] {
  const columns = input.columns?.length ? input.columns : inferColumns(input.rows)
  return columns.map((column) => {
    const resolved: ResolvedDataTableColumn = {
      key: column.key,
      label: column.label?.trim() || column.key,
      align: column.align ?? inferAlign(input.rows, column.key)
    }
    if (column.width !== undefined) resolved.width = column.width
    return resolved
  })
}
