// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'

import type { RowsResponse, StatsResponse } from '../db-modeling/api'
import {
  clearGeneratedExcels,
  createDbExcelExport,
  downloadGeneratedExcel,
  queryResponseToTable
} from './db-export'

const mocks = vi.hoisted(() => ({ saveBlob: vi.fn(), addSheet: vi.fn() }))

vi.mock('@cat-kit/fe', () => ({ saveBlob: mocks.saveBlob }))

vi.mock('infinitable/sheet', () => {
  class MockSheet {
    name = 'Sheet1'
    setCellStyle = vi.fn()
    setFrozen = vi.fn()
  }
  class MockWorkbook {
    activeSheet = new MockSheet()
    addSheet(name: string, options: { data?: readonly unknown[][] }) {
      mocks.addSheet(name, options.data)
      const sheet = new MockSheet()
      sheet.name = name
      this.activeSheet = sheet
      return sheet
    }
    removeSheet = vi.fn()
  }
  return { Workbook: MockWorkbook }
})

vi.mock('infinitable/sheet/io', () => ({
  exportWorkbookXlsx: vi.fn(async () => new Uint8Array([1, 2, 3]))
}))

afterEach(() => {
  clearGeneratedExcels()
  mocks.saveBlob.mockClear()
  mocks.addSheet.mockClear()
  vi.unstubAllGlobals()
})

function stubFetch(payload: RowsResponse | StatsResponse) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ ok: true, ...payload }) }))
  )
}

describe('db-export', () => {
  it('明细查询转二维表：使用中文展示列并保留外键解析值', () => {
    const response: RowsResponse = {
      rows: [{ id: 1, name: '华东', amount: 100 }],
      total: 1,
      display: {
        columns: [
          { name: 'name', label: '客户名称' },
          { name: 'amount', label: '金额' }
        ],
        rows: [{ name: '华东', amount: 100 }]
      }
    }
    expect(queryResponseToTable(response)).toEqual({
      headers: ['客户名称', '金额'],
      rows: [['华东', 100]]
    })
  })

  it('聚合查询转二维表：维度与聚合按中文标签顺序排列', () => {
    const response: StatsResponse = {
      groups: [],
      rows: [],
      display: {
        dimensionLabels: { region: '大区' },
        aggregationLabels: { count: '计数', sum__amount: '总和(金额)' },
        groupRows: [
          { 大区: '华东', 计数: 2, '总和(金额)': 300 },
          { 大区: '华北', 计数: 1, '总和(金额)': 100 }
        ],
        detail: { columns: [], rows: [] }
      }
    }
    expect(queryResponseToTable(response)).toEqual({
      headers: ['大区', '计数', '总和(金额)'],
      rows: [
        ['华东', 2, 300],
        ['华北', 1, 100]
      ]
    })
  })

  it('查询数据库生成 XLSX（中文表头）并返回轻量元数据', async () => {
    const payload: RowsResponse = {
      rows: [{ id: 1, region: '华东', amount: 100 }],
      total: 1,
      display: {
        columns: [
          { name: 'region', label: '大区' },
          { name: 'amount', label: '金额' }
        ],
        rows: [{ region: '华东', amount: 100 }]
      }
    }
    stubFetch(payload)

    const meta = await createDbExcelExport({
      table: 'sales_order',
      fileName: '销售/报表',
      sheetName: '销售:明细'
    })

    expect(meta).toMatchObject({
      fileName: '销售_报表.xlsx',
      sheetName: '销售_明细',
      rowCount: 1,
      columnCount: 2,
      size: 3
    })
    expect(mocks.addSheet).toHaveBeenCalledWith('销售_明细', [
      ['大区', '金额'],
      ['华东', 100]
    ])
  })

  it('下载后立即释放内存，同一 fileId 不能重复下载', async () => {
    stubFetch({
      rows: [],
      total: 0,
      display: { columns: [{ name: 'name', label: '名称' }], rows: [] }
    })

    const meta = await createDbExcelExport({ table: 'item' })
    expect(downloadGeneratedExcel(meta.fileId)).toBe(true)
    expect(mocks.saveBlob).toHaveBeenCalledTimes(1)
    const [blob, filename] = mocks.saveBlob.mock.calls[0]!
    expect(blob).toBeInstanceOf(Blob)
    expect(filename).toBe('item.xlsx')

    expect(downloadGeneratedExcel(meta.fileId)).toBe(false)
    expect(mocks.saveBlob).toHaveBeenCalledTimes(1)
  })

  it('超过保留上限时淘汰最早生成的文件', async () => {
    stubFetch({
      rows: [],
      total: 0,
      display: { columns: [{ name: 'name', label: '名称' }], rows: [] }
    })

    const metas = []
    for (let i = 0; i < 7; i++) {
      metas.push(await createDbExcelExport({ table: 'item' }))
    }
    expect(downloadGeneratedExcel(metas[0]!.fileId)).toBe(false)
    expect(downloadGeneratedExcel(metas[1]!.fileId)).toBe(true)
  })
})
