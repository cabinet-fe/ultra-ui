/**
 * 数据库查询结果 → 浏览器本地生成 XLSX。
 * 文件字节只暂存在内存注册表中，模型只拿到元数据；下载后立刻删除注册项并释放字节，
 * 未下载的文件按 TTL / 数量上限及时清理，避免长期占用内存。
 */
import { saveBlob } from '@cat-kit/fe'

import type { QueryDataParams, RowValue, RowsResponse, StatsResponse } from '../db-modeling/api'
import { queryData } from '../db-modeling/api'

export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

/** 生成文件保留时长：超时未下载即释放 */
const GENERATED_TTL_MS = 5 * 60_000
/** 最多同时保留的生成文件数（超出时先淘汰最早生成的） */
const MAX_GENERATED_EXCELS = 6

export interface ExportDbExcelParams extends QueryDataParams {
  /** 导出文件名（可选，缺省按表名生成，自动补 .xlsx） */
  fileName?: string
  /** 工作表名（可选，缺省取表名，自动清理 Excel 非法字符与超长） */
  sheetName?: string
}

/** 返回给模型与回复卡片的轻量元数据（不携带文件字节与数据行） */
export interface ExportedExcelMeta {
  fileId: string
  fileName: string
  sheetName: string
  rowCount: number
  columnCount: number
  /** 文件字节数 */
  size: number
}

export interface SheetTable {
  headers: string[]
  rows: RowValue[][]
}

interface StoredExcel extends ExportedExcelMeta {
  bytes: Uint8Array
  timer: ReturnType<typeof setTimeout>
}

const generatedExcels = new Map<string, StoredExcel>()
let exportSeq = 0

function normalizeCell(value: RowValue | undefined): RowValue {
  return value ?? null
}

/** 把 queryData 的展示投影（中文标题 / 外键解析 / 聚合分组）转成二维表数据 */
export function queryResponseToTable(response: RowsResponse | StatsResponse): SheetTable {
  if ('columns' in response.display) {
    const { columns, rows } = response.display
    if (columns.length === 0) {
      const headers = Object.keys(response.rows[0] ?? {})
      return {
        headers,
        rows: response.rows.map((row) => headers.map((key) => normalizeCell(row[key])))
      }
    }
    return {
      headers: columns.map((column) => column.label),
      rows: rows.map((row) => columns.map((column) => normalizeCell(row[column.name])))
    }
  }

  const { display } = response
  const headers = Array.from(
    new Set([
      ...Object.values(display.dimensionLabels),
      ...Object.values(display.aggregationLabels)
    ])
  )
  for (const row of display.groupRows) {
    for (const key of Object.keys(row)) {
      if (!headers.includes(key)) headers.push(key)
    }
  }
  return {
    headers,
    rows: display.groupRows.map((row) => headers.map((key) => normalizeCell(row[key])))
  }
}

function sanitizeSheetName(raw: string | undefined, table: string): string {
  const candidate = (raw?.trim() || table.trim() || 'Sheet1')
    .replace(/[[\]:*?/\\]/g, '_')
    .replace(/^'+|'+$/g, '')
    .slice(0, 31)
  if (!candidate || candidate.toLowerCase() === 'history') return '数据'
  return candidate
}

function sanitizeFileName(raw: string | undefined, table: string): string {
  const base = (raw?.trim() || table.trim() || 'export').replace(/[\\/:*?"<>|]/g, '_').trim()
  const candidate = base || 'export'
  return /\.xlsx$/i.test(candidate) ? candidate : `${candidate}.xlsx`
}

/** 释放指定生成文件的字节（可重复调用） */
export function releaseGeneratedExcel(fileId: string): void {
  const entry = generatedExcels.get(fileId)
  if (!entry) return
  clearTimeout(entry.timer)
  generatedExcels.delete(fileId)
}

/** 清空全部生成文件（页面清理 / 单测用） */
export function clearGeneratedExcels(): void {
  for (const fileId of generatedExcels.keys()) releaseGeneratedExcel(fileId)
}

function registerGeneratedExcel(meta: ExportedExcelMeta, bytes: Uint8Array): void {
  while (generatedExcels.size >= MAX_GENERATED_EXCELS) {
    const oldest = generatedExcels.keys().next().value
    if (oldest === undefined) break
    releaseGeneratedExcel(oldest)
  }
  const timer = setTimeout(() => releaseGeneratedExcel(meta.fileId), GENERATED_TTL_MS)
  const unref = (timer as { unref?: () => void }).unref
  if (unref) unref.call(timer)
  generatedExcels.set(meta.fileId, { ...meta, bytes, timer })
}

/** 查询数据库并生成 XLSX；文件字节留在内存注册表，下载时释放 */
export async function createDbExcelExport(
  params: ExportDbExcelParams,
  signal?: AbortSignal
): Promise<ExportedExcelMeta> {
  const { fileName, sheetName, ...query } = params
  const response = await queryData(query, signal)
  const table = queryResponseToTable(response)

  const [{ Workbook }, { exportWorkbookXlsx }] = await Promise.all([
    import('infinitable/sheet'),
    import('infinitable/sheet/io')
  ])
  const workbook = new Workbook()
  const defaultSheetName = workbook.activeSheet.name
  const resolvedSheetName = sanitizeSheetName(sheetName, params.table)
  const data = table.headers.length > 0 ? [table.headers, ...table.rows] : []
  const sheet = workbook.addSheet(resolvedSheetName, { data })
  if (table.headers.length > 0) {
    sheet.setCellStyle(
      { start: { row: 0, col: 0 }, end: { row: 0, col: table.headers.length - 1 } },
      { font: { bold: true } }
    )
    sheet.setFrozen(1, 0)
  }
  workbook.removeSheet(defaultSheetName)

  const bytes = await exportWorkbookXlsx(workbook)
  const meta: ExportedExcelMeta = {
    fileId: `excel_db_${++exportSeq}`,
    fileName: sanitizeFileName(fileName, params.table),
    sheetName: resolvedSheetName,
    rowCount: table.rows.length,
    columnCount: table.headers.length,
    size: bytes.byteLength
  }
  registerGeneratedExcel(meta, bytes)
  return meta
}

/** 点击下载：触发浏览器保存并立即释放内存注册项（saveBlob 内部延迟 revoke Object URL） */
export function downloadGeneratedExcel(fileId: string): boolean {
  const entry = generatedExcels.get(fileId)
  if (!entry) return false
  const { bytes, fileName } = entry
  try {
    const blob = new Blob([bytes as unknown as BlobPart], { type: XLSX_MIME })
    saveBlob(blob, fileName)
  } finally {
    releaseGeneratedExcel(fileId)
  }
  return true
}
