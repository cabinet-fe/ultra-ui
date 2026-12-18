// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick, ref } from 'vue'

import type { TableColumn } from '../../../types'
import { UTable } from '../index'
import { ColumnNode } from '../node/col'

type TableProps = Record<string, unknown>
type TableSlots = Record<string, () => unknown>

function mountTable(props: TableProps | (() => TableProps), slots?: TableSlots) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const resolveProps = typeof props === 'function' ? props : () => props
  const app = createApp({ render: () => h(UTable, resolveProps(), slots) })
  app.mount(host)

  const container = host.querySelector<HTMLElement>('.u-scroll__container')!

  return {
    host,
    container,
    headerCells: () => Array.from(host.querySelectorAll<HTMLElement>('thead tr th')),
    bodyCells: () => Array.from(host.querySelectorAll<HTMLElement>('tbody tr.u-table__row td')),
    footCells: () => Array.from(host.querySelectorAll<HTMLElement>('tfoot tr td')),
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

function scrollTo(container: HTMLElement, position: { x: number; sw: number; cw: number }) {
  Object.defineProperties(container, {
    scrollLeft: { configurable: true, value: position.x },
    scrollTop: { configurable: true, value: 0 },
    scrollWidth: { configurable: true, value: position.sw },
    clientWidth: { configurable: true, value: position.cw },
    scrollHeight: { configurable: true, value: 100 },
    clientHeight: { configurable: true, value: 100 }
  })
  container.dispatchEvent(new Event('scroll'))
}

type TableContext = ReturnType<typeof mountTable>

function surfaces(ctx: TableContext): HTMLElement[][] {
  return [ctx.headerCells(), ctx.bodyCells(), ctx.footCells()]
}

function lastFixedFlags(cells: HTMLElement[]): boolean[] {
  return cells.map((cell) => cell.classList.contains('is-last-fixed'))
}

function firstFixedFlags(cells: HTMLElement[]): boolean[] {
  return cells.map((cell) => cell.classList.contains('is-first-fixed'))
}

function expectNoFixedMarks(columns: TableColumn[]) {
  for (const column of columns) {
    expect(Object.hasOwn(column, 'isLastFixed')).toBe(false)
    expect(Object.hasOwn(column, 'isFirstFixed')).toBe(false)
  }
}

const fixedColumns: TableColumn[] = [
  { key: 'l1', name: '左一', fixed: 'left', summary: true },
  { key: 'l2', name: '左二', fixed: 'left' },
  { key: 'm1', name: '中一' },
  { key: 'r1', name: '右一', fixed: 'right' },
  { key: 'r2', name: '右二', fixed: 'right' }
]

const fixedData = [{ l1: 1, l2: 2, m1: 3, r1: 4, r2: 5 }]

describe('UTable 固定列阴影', () => {
  it('多列左/右固定时仅左固定最后一列与右固定第一列有阴影标记', async () => {
    const ctx = mountTable({ columns: fixedColumns, data: fixedData })

    scrollTo(ctx.container, { x: 300, sw: 1000, cw: 400 })
    await nextTick()

    for (const cells of surfaces(ctx)) {
      expect(cells).toHaveLength(5)
      expect(lastFixedFlags(cells)).toEqual([false, true, false, false, false])
      expect(firstFixedFlags(cells)).toEqual([false, false, false, true, false])
    }

    ctx.unmount()
  })

  it('滚动位置变化即时切换左右阴影，无需等待定时器', async () => {
    const ctx = mountTable({ columns: fixedColumns, data: fixedData })

    scrollTo(ctx.container, { x: 0, sw: 1000, cw: 400 })
    await nextTick()
    for (const cells of surfaces(ctx)) {
      expect(lastFixedFlags(cells)).toEqual([false, false, false, false, false])
      expect(firstFixedFlags(cells)).toEqual([false, false, false, true, false])
    }

    scrollTo(ctx.container, { x: 300, sw: 1000, cw: 400 })
    await nextTick()
    for (const cells of surfaces(ctx)) {
      expect(lastFixedFlags(cells)).toEqual([false, true, false, false, false])
      expect(firstFixedFlags(cells)).toEqual([false, false, false, true, false])
    }

    scrollTo(ctx.container, { x: 600, sw: 1000, cw: 400 })
    await nextTick()
    for (const cells of surfaces(ctx)) {
      expect(lastFixedFlags(cells)).toEqual([false, true, false, false, false])
      expect(firstFixedFlags(cells)).toEqual([false, false, false, false, false])
    }

    scrollTo(ctx.container, { x: 0, sw: 400, cw: 400 })
    await nextTick()
    for (const cells of surfaces(ctx)) {
      expect(lastFixedFlags(cells)).toEqual([false, false, false, false, false])
      expect(firstFixedFlags(cells)).toEqual([false, false, false, false, false])
    }

    ctx.unmount()
  })

  it('动态切换/增删固定列不残留脏标记，也不写入原始列配置', async () => {
    const l1: TableColumn = { key: 'l1', name: '左一', fixed: 'left' }
    const l2: TableColumn = { key: 'l2', name: '左二', fixed: 'left' }
    const r1: TableColumn = { key: 'r1', name: '右一', fixed: 'right', summary: true }
    const r2: TableColumn = { key: 'r2', name: '右二', fixed: 'right' }
    const l3: TableColumn = { key: 'l3', name: '左三', fixed: 'left' }
    const data = [{ l1: 1, l2: 2, r1: 3, r2: 4, l3: 5 }]

    const columns = ref<TableColumn[]>([l1, l2, r1, r2])
    const ctx = mountTable(() => ({ columns: columns.value, data }))

    scrollTo(ctx.container, { x: 300, sw: 1000, cw: 400 })
    await nextTick()
    expectNoFixedMarks([l1, l2, r1, r2])

    // 切换：原左二/右一取消固定，原左一改右固定、原右二改左固定
    l2.fixed = undefined
    r1.fixed = undefined
    l1.fixed = 'right'
    r2.fixed = 'left'
    columns.value = [...columns.value]
    await nextTick()

    for (const cells of surfaces(ctx)) {
      expect(cells).toHaveLength(4)
      expect(lastFixedFlags(cells)).toEqual([true, false, false, false])
      expect(firstFixedFlags(cells)).toEqual([false, false, false, true])
    }
    expectNoFixedMarks([l1, l2, r1, r2])

    // 增删固定列：移除原右二，加入新的左固定列
    columns.value = [l1, l3, r1]
    await nextTick()

    for (const cells of surfaces(ctx)) {
      expect(cells).toHaveLength(3)
      expect(lastFixedFlags(cells)).toEqual([true, false, false])
      expect(firstFixedFlags(cells)).toEqual([false, false, true])
    }
    expectNoFixedMarks([l1, l2, r1, r2, l3])

    ctx.unmount()
  })

  it('嵌套列节点及子节点 fixed 恒为 undefined', () => {
    const data: TableColumn = {
      key: 'group',
      name: '分组',
      fixed: 'left',
      children: [{ key: 'child', name: '子列', fixed: 'left' }]
    }
    const group = new ColumnNode(data, 0, 0)
    const child = new ColumnNode(data.children![0]!, 0, 1, group)

    expect(group.fixed).toBeUndefined()
    expect(child.fixed).toBeUndefined()
  })
})
