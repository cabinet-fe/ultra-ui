import { o } from '@cat-kit/core'
import { bem, type BEM } from '@veltra/utils'
import { useSlots, type Ref } from 'vue'

import type {
  TableColumnRenderContext,
  TableColumnSlotsScope,
  TableProps,
  TableRow,
  RenderReturn,
  TableRowSlotsScope
} from '../../types'
import type { ColumnNode } from './node/col'

interface Options {
  props: TableProps
  cls: BEM<'table'>
  leftFixed: Ref<boolean>
  rightFixed: Ref<boolean>
}

interface UseTableReturn {
  getColumnSlotsNode: (ctx: TableColumnSlotsScope | TableColumnRenderContext) => RenderReturn
  getHeaderSlotsNode: (ctx: { column: ColumnNode }) => RenderReturn
  getExpandRowSlotsNode: (ctx: TableRowSlotsScope) => RenderReturn
  getCellClass: (column: ColumnNode) => string
  getHeaderCellClass: (column: ColumnNode) => string
  getCellCtx: (
    row: TableRow,
    column: ColumnNode
  ) => TableColumnSlotsScope | TableColumnRenderContext
}

export function useTable(options: Options): UseTableReturn {
  const { props, cls, leftFixed, rightFixed } = options

  const slots = useSlots()

  const getColumnSlotsNode = (
    ctx: TableColumnSlotsScope | TableColumnRenderContext
  ): RenderReturn => {
    const column = ctx.column.data

    const { render, key } = column

    if (render) return render(ctx)

    const slotsRender = props.slots?.[`column:${key}`] ?? slots[`column:${key}`]

    if (slotsRender) return slotsRender(ctx)

    return ctx.val
  }

  const getHeaderSlotsNode = (ctx: { column: ColumnNode }): RenderReturn => {
    const column = ctx.column.data
    const { nameRender, key } = column

    if (nameRender) return nameRender(ctx)

    const slotsRender = props.slots?.[`header:${key}`] ?? slots[`header:${key}`]

    if (slotsRender) return slotsRender(ctx)

    return column.name
  }

  const getExpandRowSlotsNode = (ctx: TableRowSlotsScope): RenderReturn => {
    const slotsRender = props.slots?.['row:expand'] ?? slots['row:expand']

    if (slotsRender) return slotsRender(ctx)
    return null
  }

  const cellCls = cls.e('cell')

  const getCommonClassName = (column: ColumnNode, left: boolean, right: boolean): string => {
    const classList: string[] = [cellCls]

    left && column.isLastFixed && classList.push(bem.is('last-fixed'))

    right && column.isFirstFixed && classList.push(bem.is('first-fixed'))

    if (column.fixed) {
      classList.push(bem.is('fixed-' + column.fixed))
    }

    const textEllipsis = column.textEllipsis ?? props.textEllipsis === true
    if (textEllipsis) {
      classList.push(bem.is('ellipsis'))
    }

    return classList.join(' ')
  }

  /**
   * B1: 单元格类名按 ColumnNode 身份缓存。
   *
   * 对同一列，类名只取决于 (column.fixed, column.isLastFixed, column.isFirstFixed,
   * column.align, column.textEllipsis, leftFixed, rightFixed, props.textEllipsis)。
   * 其中前五个绑定在 ColumnNode 实例上或随列配置读取，其余三个共 8 种组合，
   * 用 8 槽位 WeakMap 按位索引，避免滚动/开关切换时清缓存与 render flush 顺序竞态；
   * 节点随列树重建由 GC 自动释放。
   */
  const createClassCaches = (): WeakMap<ColumnNode, string>[] =>
    Array.from({ length: 8 }, () => new WeakMap<ColumnNode, string>())

  const cellClassCaches = createClassCaches()
  const headerCellClassCaches = createClassCaches()

  const classCacheMask = (left: boolean, right: boolean): number =>
    (left ? 1 : 0) | (right ? 2 : 0) | (props.textEllipsis ? 4 : 0)

  const getCellClass = (column: ColumnNode): string => {
    const left = leftFixed.value
    const right = rightFixed.value
    const cache = cellClassCaches[classCacheMask(left, right)]!
    const cached = cache.get(column)
    if (cached !== undefined) return cached
    const result = getCommonClassName(column, left, right) + ` ${bem.is(column.align)}`
    cache.set(column, result)
    return result
  }

  const getHeaderCellClass = (column: ColumnNode): string => {
    const left = leftFixed.value
    const right = rightFixed.value
    const cache = headerCellClassCaches[classCacheMask(left, right)]!
    const cached = cache.get(column)
    if (cached !== undefined) return cached
    const result = getCommonClassName(column, left, right) + ` ${bem.is(column.headerAlign)}`
    cache.set(column, result)
    return result
  }

  const getCellCtx = (
    row: TableRow,
    column: ColumnNode
  ): TableColumnSlotsScope | TableColumnRenderContext => {
    const rowData = row.data
    const val = column.key ? o(rowData).get(column.key) : undefined

    const ctx = {
      row,
      column,
      rowData,
      val,
      model: {
        modelValue: val,
        'onUpdate:modelValue': (val: any) => {
          rowData[column.key] = val
        }
      }
    }

    return ctx
  }

  return {
    getColumnSlotsNode,
    getHeaderSlotsNode,
    getExpandRowSlotsNode,
    getCellClass,
    getHeaderCellClass,
    getCellCtx
  }
}
