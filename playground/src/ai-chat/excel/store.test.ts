import { afterEach, describe, expect, it } from 'vite-plus/test'

import {
  analyzeExcelData,
  inspectExcelSheet,
  listExcelFileSummaries,
  previewExcelRows,
  registerExcelRows,
  removeExcelFile
} from './store'

afterEach(() => {
  for (const file of listExcelFileSummaries()) {
    removeExcelFile(file.fileId)
  }
})

describe('excel store', () => {
  it('inspectExcelSheet 返回列类型画像与数值统计，且仅携带最多 3 行样例', () => {
    registerExcelRows(
      'sales.xlsx',
      'Sheet1',
      ['大区', '销售额', '备注'],
      [
        { 大区: '华东', 销售额: 100, 备注: 'a' },
        { 大区: '华北', 销售额: 200, 备注: null },
        { 大区: '华东', 销售额: 300, 备注: 'c' },
        { 大区: '华南', 销售额: 400, 备注: 'd' }
      ],
      'f1'
    )

    const info = inspectExcelSheet('f1')
    expect(info.rowCount).toBe(4)
    expect(info.colCount).toBe(3)
    expect(info.sampleRows).toHaveLength(3)
    expect(info.columns.find((c) => c.name === '销售额')).toMatchObject({
      type: 'number',
      nonEmptyCount: 4,
      nullCount: 0,
      min: 100,
      max: 400,
      sum: 1000,
      avg: 250
    })
    expect(info.columns.find((c) => c.name === '备注')).toMatchObject({
      type: 'string',
      nonEmptyCount: 3,
      nullCount: 1
    })
  })

  it('previewExcelRows 强制限制最大 20 行并支持列裁剪', () => {
    const rows = Array.from({ length: 40 }, (_, i) => ({
      id: i + 1,
      name: `item-${i + 1}`,
      extra: 'x'
    }))
    registerExcelRows('big.xlsx', 'Sheet1', ['id', 'name', 'extra'], rows, 'f2')

    const preview = previewExcelRows({
      fileId: 'f2',
      offset: 5,
      limit: 100,
      columns: ['id', 'name']
    })
    expect(preview.totalRows).toBe(40)
    expect(preview.offset).toBe(5)
    expect(preview.limit).toBe(20)
    expect(preview.rows).toHaveLength(20)
    expect(preview.rows[0]).toEqual({ id: 6, name: 'item-6' })
  })

  it('analyzeExcelData 支持过滤、分组、多聚合与排序 TopN', () => {
    registerExcelRows(
      'orders.xlsx',
      'Orders',
      ['大区', '品类', '销售额'],
      [
        { 大区: '华东', 品类: 'A', 销售额: 100 },
        { 大区: '华东', 品类: 'A', 销售额: 150 },
        { 大区: '华北', 品类: 'A', 销售额: 300 },
        { 大区: '华南', 品类: 'B', 销售额: 999 }
      ],
      'f3'
    )

    const result = analyzeExcelData({
      fileId: 'f3',
      filters: [{ column: '品类', op: 'eq', value: 'A' }],
      groupBy: ['大区'],
      aggregations: [
        { func: 'sum', column: '销售额', alias: '总销售额' },
        { func: 'count', alias: '订单数' }
      ],
      sortBy: '总销售额',
      sortOrder: 'desc',
      topN: 10
    })

    expect(result.matchedRows).toBe(3)
    expect(result.totalGroups).toBe(2)
    expect(result.truncated).toBe(false)
    expect(result.rows).toEqual([
      { 大区: '华北', 总销售额: 300, 订单数: 1 },
      { 大区: '华东', 总销售额: 250, 订单数: 2 }
    ])
  })
})
