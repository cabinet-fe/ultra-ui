// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, ref } from 'vue'

import type { TableColumn } from '../../../types'
import { UTable } from '../index'

type TableProps = Record<string, unknown>
type TableSlots = Record<string, () => unknown>

function mountTable(props: TableProps | (() => TableProps), slots?: TableSlots) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const resolveProps = typeof props === 'function' ? props : () => props
  const app = createApp({ render: () => h(UTable, resolveProps(), slots) })
  app.mount(host)

  return {
    host,
    headerCells: () => Array.from(host.querySelectorAll<HTMLElement>('thead tr th')),
    bodyCells: () => Array.from(host.querySelectorAll<HTMLElement>('tbody tr.u-table__row td')),
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

function ellipsisFlags(cells: HTMLElement[]): boolean[] {
  return cells.map((cell) => cell.classList.contains('is-ellipsis'))
}

const columns: TableColumn[] = [
  { key: 'a', name: 'A' },
  { key: 'b', name: 'B', textEllipsis: false },
  { key: 'c', name: 'C', textEllipsis: true }
]

const data = [{ a: 'a1', b: 'b1', c: 'c1' }]

describe('UTable textEllipsis 列级配置', () => {
  const hosts: ReturnType<typeof mountTable>[] = []

  afterEach(() => {
    while (hosts.length) hosts.pop()!.unmount()
    vi.useRealTimers()
  })

  it('整表开启时普通列带 is-ellipsis，列级 false 可单列关闭，内置多选/序号列不省略', () => {
    const ctx = mountTable({ textEllipsis: true, checkable: true, showIndex: true, columns, data })
    hosts.push(ctx)

    // 多选列 + 序号列 + a(继承) + b(关闭) + c(开启)
    expect(ellipsisFlags(ctx.bodyCells())).toEqual([false, false, true, false, true])
    expect(ellipsisFlags(ctx.headerCells())).toEqual([false, false, true, false, true])
    expect(ctx.host.querySelector('.is-text-ellipsis')).toBeNull()
  })

  it('内置单选列与序号列在整表开启时也不省略', () => {
    const ctx = mountTable({ textEllipsis: true, selectable: true, showIndex: true, columns, data })
    hosts.push(ctx)

    expect(ellipsisFlags(ctx.bodyCells())).toEqual([false, false, true, false, true])
  })

  it('整表未开启时列级 textEllipsis: true 可单列开启', () => {
    const ctx = mountTable({ columns, data })
    hosts.push(ctx)

    expect(ellipsisFlags(ctx.bodyCells())).toEqual([false, false, true])
    expect(ellipsisFlags(ctx.headerCells())).toEqual([false, false, true])
  })

  it('列级开启且整表未开启时仍挂载 UTip，悬浮截断纯文本可弹出提示', async () => {
    vi.useFakeTimers()

    const ctx = mountTable({ columns, data })
    hosts.push(ctx)

    const popContainer = document.getElementById('pop-container')
    expect(popContainer?.querySelector('.u-tip__content')).toBeNull()

    const cell = ctx.bodyCells()[2]!
    const content = cell.querySelector<HTMLElement>('.u-table__cell-content')!
    Object.defineProperties(content, {
      scrollWidth: { configurable: true, value: 300 },
      clientWidth: { configurable: true, value: 100 }
    })

    cell.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    vi.advanceTimersByTime(200)
    await nextTick()

    expect(popContainer?.querySelector('.u-tip__content')?.textContent).toContain('c1')
  })

  it('动态切换 props.textEllipsis 时单元格 is-ellipsis 立即同步', async () => {
    const textEllipsis = ref(false)
    const dynamicColumns: TableColumn[] = [
      { key: 'a', name: 'A' },
      { key: 'b', name: 'B', textEllipsis: false }
    ]
    const ctx = mountTable(() => ({
      columns: dynamicColumns,
      data: [{ a: 'a1', b: 'b1' }],
      textEllipsis: textEllipsis.value
    }))
    hosts.push(ctx)

    expect(ellipsisFlags(ctx.bodyCells())).toEqual([false, false])
    expect(ellipsisFlags(ctx.headerCells())).toEqual([false, false])

    textEllipsis.value = true
    await nextTick()
    expect(ellipsisFlags(ctx.bodyCells())).toEqual([true, false])
    expect(ellipsisFlags(ctx.headerCells())).toEqual([true, false])

    textEllipsis.value = false
    await nextTick()
    expect(ellipsisFlags(ctx.bodyCells())).toEqual([false, false])
    expect(ellipsisFlags(ctx.headerCells())).toEqual([false, false])
  })
})
