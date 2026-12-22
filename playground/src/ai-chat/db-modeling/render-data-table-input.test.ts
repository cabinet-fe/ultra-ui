import { describe, expect, it } from 'vite-plus/test'

import {
  resolveDataTableColumns,
  validateRenderDataTableInput,
  type RenderDataTableInput
} from './render-data-table-input'

describe('validateRenderDataTableInput', () => {
  it('接受纯 JSON 表格结构并保留显式列定义', () => {
    const result = validateRenderDataTableInput({
      summary: ' 订单明细 ',
      columns: [
        { key: 'orderNo', label: '订单号' },
        { key: 'amount', label: '金额', align: 'right', width: 120 }
      ],
      rows: [
        { orderNo: 'SO-1', amount: 100 },
        { orderNo: 'SO-2', amount: null }
      ]
    })
    expect(result).toEqual({
      ok: true,
      value: {
        summary: '订单明细',
        columns: [
          { key: 'orderNo', label: '订单号' },
          { key: 'amount', label: '金额', align: 'right', width: 120 }
        ],
        rows: [
          { orderNo: 'SO-1', amount: 100 },
          { orderNo: 'SO-2', amount: null }
        ]
      }
    })
  })

  it('缺省 columns 时允许空数组，rows 允许为空', () => {
    const result = validateRenderDataTableInput({ summary: '空表', rows: [] })
    expect(result).toEqual({ ok: true, value: { summary: '空表', rows: [] } })
  })

  it('拒绝缺 summary、非数组 rows、非对象行与非标量值', () => {
    expect(validateRenderDataTableInput({ rows: [] })).toMatchObject({
      ok: false,
      error: expect.stringContaining('summary')
    })
    expect(validateRenderDataTableInput({ summary: 'x', rows: {} })).toMatchObject({
      ok: false,
      error: expect.stringContaining('rows')
    })
    expect(validateRenderDataTableInput({ summary: 'x', rows: [1] })).toMatchObject({
      ok: false,
      error: expect.stringContaining('rows[0]')
    })
    expect(
      validateRenderDataTableInput({ summary: 'x', rows: [{ nested: { a: 1 } }] })
    ).toMatchObject({ ok: false, error: expect.stringContaining('标量') })
  })

  it('拒绝非法列定义（缺 key / 重复 key / 非法对齐 / 非正数宽度）', () => {
    expect(
      validateRenderDataTableInput({ summary: 'x', columns: [{ key: '' }], rows: [] })
    ).toMatchObject({ ok: false, error: expect.stringContaining('columns[0].key') })
    expect(
      validateRenderDataTableInput({
        summary: 'x',
        columns: [{ key: 'a' }, { key: 'a' }],
        rows: []
      })
    ).toMatchObject({ ok: false, error: expect.stringContaining('重复') })
    expect(
      validateRenderDataTableInput({
        summary: 'x',
        columns: [{ key: 'a', align: 'middle' }],
        rows: []
      })
    ).toMatchObject({ ok: false, error: expect.stringContaining('align') })
    expect(
      validateRenderDataTableInput({ summary: 'x', columns: [{ key: 'a', width: 0 }], rows: [] })
    ).toMatchObject({ ok: false, error: expect.stringContaining('width') })
  })
})

describe('resolveDataTableColumns', () => {
  it('缺省按 rows 键出现顺序推导列，数值列右对齐、文本列左对齐', () => {
    const input: RenderDataTableInput = {
      summary: '明细',
      rows: [
        { name: 'A', amount: 10 },
        { amount: 20, status: null, name: 'B' }
      ]
    }
    expect(resolveDataTableColumns(input)).toEqual([
      { key: 'name', label: 'name', align: 'left' },
      { key: 'amount', label: 'amount', align: 'right' },
      { key: 'status', label: 'status', align: 'left' }
    ])
  })

  it('显式列定义优先并补齐缺省标题与对齐', () => {
    const input: RenderDataTableInput = {
      summary: '明细',
      columns: [
        { key: 'amount', label: ' 金额 ' },
        { key: 'name', align: 'center' }
      ],
      rows: [{ name: 'A', amount: 10 }]
    }
    expect(resolveDataTableColumns(input)).toEqual([
      { key: 'amount', label: '金额', align: 'right' },
      { key: 'name', label: 'name', align: 'center' }
    ])
  })
})
