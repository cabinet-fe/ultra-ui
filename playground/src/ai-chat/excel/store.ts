import type { Sheet } from 'infinitable/sheet'
import { shallowRef } from 'vue'

export type ExcelCellValue = string | number | boolean | null
export type ExcelRow = Record<string, ExcelCellValue>
export type ExcelColumnType = 'number' | 'string' | 'boolean' | 'mixed' | 'empty'

export interface ParsedExcelSheet {
  name: string
  headers: string[]
  rows: ExcelRow[]
  rowCount: number
  colCount: number
}

export interface ParsedExcelFile {
  fileId: string
  name: string
  sheets: ParsedExcelSheet[]
  uploadedAt: number
}

export interface ExcelFileSummary {
  fileId: string
  name: string
  sheets: { name: string; rowCount: number; colCount: number }[]
}

export interface ExcelColumnSchema {
  name: string
  type: ExcelColumnType
  nonEmptyCount: number
  nullCount: number
  uniqueCount: number
  samples: ExcelCellValue[]
  min?: number
  max?: number
  sum?: number
  avg?: number
}

export interface ExcelSheetInspection {
  fileId: string
  fileName: string
  sheetName: string
  rowCount: number
  colCount: number
  columns: ExcelColumnSchema[]
  sampleRows: ExcelRow[]
}

export type ExcelFilterOp = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'contains'

export interface ExcelFilter {
  column: string
  op: ExcelFilterOp
  value: ExcelCellValue
}

export type ExcelAggFunc = 'count' | 'sum' | 'avg' | 'min' | 'max'

export interface ExcelAggregation {
  func: ExcelAggFunc
  column?: string
  alias?: string
}

export interface AnalyzeExcelParams {
  fileId: string
  sheetName?: string
  filters?: ExcelFilter[]
  groupBy?: string[]
  aggregations?: ExcelAggregation[]
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  topN?: number
}

export interface AnalyzeExcelResult {
  fileId: string
  sheetName: string
  matchedRows: number
  totalGroups: number
  truncated: boolean
  rows: Record<string, ExcelCellValue>[]
}

export interface PreviewExcelRowsParams {
  fileId: string
  sheetName?: string
  offset?: number
  limit?: number
  columns?: string[]
}

export interface PreviewExcelRowsResult {
  fileId: string
  sheetName: string
  totalRows: number
  offset: number
  limit: number
  columns: string[]
  rows: ExcelRow[]
}

const MAX_PREVIEW_LIMIT = 20
const MAX_TOP_N = 50
const MAX_SAMPLE_VALUES = 3
const SAMPLE_ROW_COUNT = 3

/** 内存注册表：原始 Excel 数据仅留在此处，绝不放进 LLM 上下文 */
const registry = new Map<string, ParsedExcelFile>()

/** 供 UI 展示的轻量文件摘要（不含任何行数据） */
export const loadedExcelFiles = shallowRef<ExcelFileSummary[]>([])

let fileSeq = 0

function syncSummaries(): void {
  loadedExcelFiles.value = Array.from(registry.values(), (file) => ({
    fileId: file.fileId,
    name: file.name,
    sheets: file.sheets.map((s) => ({ name: s.name, rowCount: s.rowCount, colCount: s.colCount }))
  }))
}

function normalizeCellValue(raw: ExcelCellValue | undefined): ExcelCellValue {
  if (raw === undefined || raw === null || raw === '') return null
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null
  if (typeof raw === 'boolean') return raw
  return String(raw).trim() === '' ? null : String(raw)
}

function extractSheetData(sheet: Sheet): ParsedExcelSheet {
  const rowTotal = sheet.rows
  const colTotal = sheet.cols

  // 先探测实际有数据的最后一行与最后一列，跳过工作表尾部的空白格式区域
  let lastRow = -1
  let lastCol = -1
  for (let r = 0; r < rowTotal; r++) {
    for (let c = 0; c < colTotal; c++) {
      const val = normalizeCellValue(sheet.getCellData({ row: r, col: c })?.v)
      if (val !== null) {
        if (r > lastRow) lastRow = r
        if (c > lastCol) lastCol = c
      }
    }
  }

  if (lastRow < 0 || lastCol < 0) {
    return { name: sheet.name, headers: [], rows: [], rowCount: 0, colCount: 0 }
  }

  const colCount = lastCol + 1
  const usedHeaders = new Set<string>()
  const headers: string[] = []
  for (let c = 0; c < colCount; c++) {
    const rawHeader = normalizeCellValue(sheet.getCellData({ row: 0, col: c })?.v)
    const base = rawHeader !== null ? String(rawHeader).trim() : `列_${c + 1}`
    let header = base || `列_${c + 1}`
    let suffix = 2
    while (usedHeaders.has(header)) {
      header = `${base}_${suffix++}`
    }
    usedHeaders.add(header)
    headers.push(header)
  }

  const rows: ExcelRow[] = []
  for (let r = 1; r <= lastRow; r++) {
    const row: ExcelRow = {}
    let hasValue = false
    for (let c = 0; c < colCount; c++) {
      const val = normalizeCellValue(sheet.getCellData({ row: r, col: c })?.v)
      if (val !== null) hasValue = true
      row[headers[c]!] = val
    }
    if (hasValue) rows.push(row)
  }

  return { name: sheet.name, headers, rows, rowCount: rows.length, colCount }
}

function registerParsedFile(
  name: string,
  sheets: ParsedExcelSheet[],
  fixedId?: string
): ExcelFileSummary {
  const fileId = fixedId ?? `excel_${++fileSeq}`
  const entry: ParsedExcelFile = { fileId, name, sheets, uploadedAt: Date.now() }
  registry.set(fileId, entry)
  syncSummaries()
  return {
    fileId: entry.fileId,
    name: entry.name,
    sheets: entry.sheets.map((s) => ({ name: s.name, rowCount: s.rowCount, colCount: s.colCount }))
  }
}

/** 解析本地 .xlsx / .csv 文件并注册到内存（原始行不进入 LLM 上下文，按需动态加载引擎） */
export async function parseAndRegisterExcelFile(file: File): Promise<ExcelFileSummary> {
  const lower = file.name.toLowerCase()
  if (lower.endsWith('.csv')) {
    const [{ Workbook }, { importCsv }, text] = await Promise.all([
      import('infinitable/sheet'),
      import('infinitable/sheet/io'),
      file.text()
    ])
    const wb = new Workbook()
    const sheet = wb.activeSheet
    sheet.setName(file.name.replace(/\.csv$/i, '') || 'Sheet1')
    importCsv(text, sheet)
    return registerParsedFile(file.name, [extractSheetData(sheet)])
  }

  if (lower.endsWith('.xlsx')) {
    const [{ importXlsx }, buffer] = await Promise.all([
      import('infinitable/sheet/io'),
      file.arrayBuffer()
    ])
    const wb = await importXlsx(new Uint8Array(buffer))
    const sheets = wb.getSheets().map(extractSheetData)
    return registerParsedFile(file.name, sheets)
  }

  throw new Error(`不支持的文件格式「${file.name}」，请上传 .xlsx 或 .csv 文件`)
}

/** 直接从二维表数据注册（便于单测） */
export function registerExcelRows(
  name: string,
  sheetName: string,
  headers: string[],
  rows: ExcelRow[],
  fixedId?: string
): ExcelFileSummary {
  return registerParsedFile(
    name,
    [{ name: sheetName, headers, rows, rowCount: rows.length, colCount: headers.length }],
    fixedId
  )
}

export function removeExcelFile(fileId: string): void {
  if (registry.delete(fileId)) syncSummaries()
}

export function listExcelFileSummaries(): ExcelFileSummary[] {
  return Array.from(registry.values(), (file) => ({
    fileId: file.fileId,
    name: file.name,
    sheets: file.sheets.map((s) => ({ name: s.name, rowCount: s.rowCount, colCount: s.colCount }))
  }))
}

function resolveSheet(
  fileId: string,
  sheetName?: string
): { file: ParsedExcelFile; sheet: ParsedExcelSheet } {
  const file = registry.get(fileId)
  if (!file) {
    throw new Error(
      `未找到 fileId="${fileId}" 的 Excel 文件，请先调用 listExcelFiles 查看已加载文件`
    )
  }
  const sheet = sheetName ? file.sheets.find((s) => s.name === sheetName) : file.sheets[0]
  if (!sheet) {
    const available = file.sheets.map((s) => s.name).join('、')
    throw new Error(`文件「${file.name}」中不存在工作表「${sheetName}」（可用：${available}）`)
  }
  return { file, sheet }
}

function roundNumber(n: number): number {
  return Number(n.toFixed(4))
}

function toFiniteNumber(val: ExcelCellValue): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

/** 探测工作表结构、列类型、缺失值、数值分布与前 3 行样例 */
export function inspectExcelSheet(fileId: string, sheetName?: string): ExcelSheetInspection {
  const { file, sheet } = resolveSheet(fileId, sheetName)

  const columns: ExcelColumnSchema[] = sheet.headers.map((header) => {
    let nonEmptyCount = 0
    let nullCount = 0
    let numCount = 0
    let strCount = 0
    let boolCount = 0
    let sum = 0
    let min = Infinity
    let max = -Infinity
    const unique = new Set<string>()
    const samples: ExcelCellValue[] = []

    for (const row of sheet.rows) {
      const val = row[header] ?? null
      if (val === null) {
        nullCount++
        continue
      }
      nonEmptyCount++
      unique.add(String(val))
      if (samples.length < MAX_SAMPLE_VALUES && !samples.includes(val)) {
        samples.push(val)
      }
      if (typeof val === 'boolean') {
        boolCount++
      } else if (typeof val === 'number') {
        numCount++
        sum += val
        if (val < min) min = val
        if (val > max) max = val
      } else {
        strCount++
      }
    }

    const type: ExcelColumnType =
      nonEmptyCount === 0
        ? 'empty'
        : numCount === nonEmptyCount
          ? 'number'
          : boolCount === nonEmptyCount
            ? 'boolean'
            : strCount === nonEmptyCount
              ? 'string'
              : 'mixed'

    const schema: ExcelColumnSchema = {
      name: header,
      type,
      nonEmptyCount,
      nullCount,
      uniqueCount: unique.size,
      samples
    }
    if (type === 'number' && numCount > 0) {
      schema.min = roundNumber(min)
      schema.max = roundNumber(max)
      schema.sum = roundNumber(sum)
      schema.avg = roundNumber(sum / numCount)
    }
    return schema
  })

  return {
    fileId: file.fileId,
    fileName: file.name,
    sheetName: sheet.name,
    rowCount: sheet.rowCount,
    colCount: sheet.colCount,
    columns,
    sampleRows: sheet.rows.slice(0, SAMPLE_ROW_COUNT)
  }
}

/** 分页预览少量行（最多 20 行，防止上下文爆炸） */
export function previewExcelRows(params: PreviewExcelRowsParams): PreviewExcelRowsResult {
  const { file, sheet } = resolveSheet(params.fileId, params.sheetName)
  const offset = Math.max(0, Math.floor(params.offset ?? 0))
  const limit = Math.min(MAX_PREVIEW_LIMIT, Math.max(1, Math.floor(params.limit ?? 10)))
  const columns = params.columns?.length
    ? params.columns.filter((c) => sheet.headers.includes(c))
    : sheet.headers

  if (params.columns?.length && !columns.length) {
    throw new Error(`指定的列均不存在（可用列：${sheet.headers.join('、')}）`)
  }

  const rows = sheet.rows.slice(offset, offset + limit).map((row) => {
    const projected: ExcelRow = {}
    for (const col of columns) projected[col] = row[col] ?? null
    return projected
  })

  return {
    fileId: file.fileId,
    sheetName: sheet.name,
    totalRows: sheet.rowCount,
    offset,
    limit,
    columns,
    rows
  }
}

function matchesFilter(row: ExcelRow, filter: ExcelFilter): boolean {
  const actual = row[filter.column] ?? null
  const expected = filter.value
  switch (filter.op) {
    case 'eq':
      return actual === expected
    case 'neq':
      return actual !== expected
    case 'contains':
      return (
        actual !== null &&
        expected !== null &&
        String(actual).toLowerCase().includes(String(expected).toLowerCase())
      )
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      const aNum = toFiniteNumber(actual)
      const bNum = toFiniteNumber(expected)
      if (aNum !== null && bNum !== null) {
        if (filter.op === 'gt') return aNum > bNum
        if (filter.op === 'gte') return aNum >= bNum
        if (filter.op === 'lt') return aNum < bNum
        return aNum <= bNum
      }
      if (actual === null || expected === null) return false
      const aStr = String(actual)
      const bStr = String(expected)
      if (filter.op === 'gt') return aStr > bStr
      if (filter.op === 'gte') return aStr >= bStr
      if (filter.op === 'lt') return aStr < bStr
      return aStr <= bStr
    }
  }
}

function computeAggregation(rows: ExcelRow[], agg: ExcelAggregation): ExcelCellValue {
  if (agg.func === 'count') {
    if (!agg.column) return rows.length
    return rows.reduce(
      (acc, row) => (row[agg.column!] !== null && row[agg.column!] !== undefined ? acc + 1 : acc),
      0
    )
  }

  if (!agg.column) {
    throw new Error(`聚合函数 ${agg.func} 必须指定 column`)
  }
  const nums: number[] = []
  for (const row of rows) {
    const n = toFiniteNumber(row[agg.column] ?? null)
    if (n !== null) nums.push(n)
  }
  if (!nums.length) return null
  if (agg.func === 'sum') return roundNumber(nums.reduce((a, b) => a + b, 0))
  if (agg.func === 'avg') return roundNumber(nums.reduce((a, b) => a + b, 0) / nums.length)
  if (agg.func === 'min') return roundNumber(Math.min(...nums))
  return roundNumber(Math.max(...nums))
}

function compareValues(a: ExcelCellValue, b: ExcelCellValue, order: 'asc' | 'desc'): number {
  const dir = order === 'asc' ? 1 : -1
  if (a === b) return 0
  if (a === null) return 1
  if (b === null) return -1
  if (typeof a === 'number' && typeof b === 'number') return (a - b) * dir
  return String(a).localeCompare(String(b), 'zh-CN') * dir
}

/** 本地执行过滤 + 分组 + 聚合 + 排序 + TopN，只把精简统计结果返回给模型 */
export function analyzeExcelData(params: AnalyzeExcelParams): AnalyzeExcelResult {
  const { file, sheet } = resolveSheet(params.fileId, params.sheetName)
  const filters = params.filters ?? []
  const groupBy = params.groupBy ?? []
  const aggregations: ExcelAggregation[] = params.aggregations?.length
    ? params.aggregations
    : [{ func: 'count', alias: 'count' }]

  for (const f of filters) {
    if (!sheet.headers.includes(f.column)) {
      throw new Error(`过滤列「${f.column}」不存在（可用列：${sheet.headers.join('、')}）`)
    }
  }
  for (const col of groupBy) {
    if (!sheet.headers.includes(col)) {
      throw new Error(`分组列「${col}」不存在（可用列：${sheet.headers.join('、')}）`)
    }
  }
  for (const agg of aggregations) {
    if (agg.column && !sheet.headers.includes(agg.column)) {
      throw new Error(`聚合列「${agg.column}」不存在（可用列：${sheet.headers.join('、')}）`)
    }
  }

  const matched = filters.length
    ? sheet.rows.filter((row) => filters.every((f) => matchesFilter(row, f)))
    : sheet.rows

  const groups = new Map<string, ExcelRow[]>()
  if (!groupBy.length) {
    groups.set('__all__', matched)
  } else {
    for (const row of matched) {
      const key = JSON.stringify(groupBy.map((col) => row[col] ?? null))
      const bucket = groups.get(key)
      if (bucket) bucket.push(row)
      else groups.set(key, [row])
    }
  }

  const resultRows: Record<string, ExcelCellValue>[] = []
  for (const bucket of groups.values()) {
    const out: Record<string, ExcelCellValue> = {}
    if (groupBy.length) {
      for (const col of groupBy) out[col] = bucket[0]?.[col] ?? null
    }
    for (const agg of aggregations) {
      const key = agg.alias || (agg.column ? `${agg.func}_${agg.column}` : agg.func)
      out[key] = computeAggregation(bucket, agg)
    }
    resultRows.push(out)
  }

  if (params.sortBy) {
    const order = params.sortOrder ?? 'desc'
    const sortKey = params.sortBy
    resultRows.sort((a, b) => compareValues(a[sortKey] ?? null, b[sortKey] ?? null, order))
  }

  const topN = Math.min(MAX_TOP_N, Math.max(1, Math.floor(params.topN ?? 20)))
  const truncated = resultRows.length > topN

  return {
    fileId: file.fileId,
    sheetName: sheet.name,
    matchedRows: matched.length,
    totalGroups: resultRows.length,
    truncated,
    rows: resultRows.slice(0, topN)
  }
}
