// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick, ref } from 'vue'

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
    rows: () => Array.from(host.querySelectorAll<HTMLElement>('tbody > tr.u-table__row')),
    stripes: () => {
      return Array.from(host.querySelectorAll<HTMLElement>('tbody > tr.u-table__row')).map((tr) =>
        tr.classList.contains('is-stripe')
      )
    },
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

function expectAlternating(ctx: ReturnType<typeof mountTable>, expectedLength?: number): boolean[] {
  const actual = ctx.stripes()
  if (expectedLength !== undefined) expect(actual).toHaveLength(expectedLength)
  expect(actual).toEqual(actual.map((_, i) => i % 2 === 1))
  return actual
}

const columns = [{ key: 'name', name: '名称' }]

const treeData = [
  {
    id: 1,
    name: 'A',
    children: [
      {
        id: 11,
        name: 'A-1',
        children: [
          { id: 111, name: 'A-1-1' },
          { id: 112, name: 'A-1-2' }
        ]
      },
      { id: 12, name: 'A-2' }
    ]
  },
  {
    id: 2,
    name: 'B',
    children: [
      { id: 21, name: 'B-1' },
      { id: 22, name: 'B-2' },
      { id: 23, name: 'B-3' }
    ]
  },
  { id: 3, name: 'C' }
]

const flatData = [
  { id: 1, name: 'R1' },
  { id: 2, name: 'R2' },
  { id: 3, name: 'R3' },
  { id: 4, name: 'R4' },
  { id: 5, name: 'R5' }
]

describe('UTable 斑马纹', () => {
  it('树形表格按展平可见行序交替，不受同级序号影响', () => {
    const ctx = mountTable({ data: treeData, columns, tree: true, defaultExpandAll: true })
    expectAlternating(ctx, 10)
    ctx.unmount()
  })

  it('树形表格动态展开/收起后立即重新交替', async () => {
    const ctx = mountTable({ data: treeData, columns, tree: true })
    expectAlternating(ctx, 3)

    ctx.host.querySelector<HTMLElement>('.u-table__expand-toggle')!.click()
    await nextTick()
    expectAlternating(ctx, 5)

    ctx.host.querySelector<HTMLElement>('.u-table__expand-toggle')!.click()
    await nextTick()
    expectAlternating(ctx, 3)

    ctx.unmount()
  })

  it('树形表格自定义子节点键时正常展开并按可见行序交替', async () => {
    const data = [
      {
        id: 1,
        name: 'A',
        sub: [
          { id: 11, name: 'A-1' },
          { id: 12, name: 'A-2' }
        ]
      },
      { id: 2, name: 'B', sub: [{ id: 21, name: 'B-1' }] },
      { id: 3, name: 'C' }
    ]
    const ctx = mountTable({ data, columns, tree: 'sub', defaultExpandAll: true })
    expectAlternating(ctx, 6)

    // 收起全部后仅剩 3 个根节点，斑马纹保持交替
    ctx.host.querySelector<HTMLElement>('.u-table__expand-all')!.click()
    await nextTick()
    expectAlternating(ctx, 3)

    ctx.unmount()
  })

  it('stripe 关闭时无斑马纹，动态开关后恢复交替', async () => {
    const stripe = ref(false)
    const ctx = mountTable(() => ({ data: flatData, columns, stripe: stripe.value }))

    expect(ctx.stripes()).toEqual([false, false, false, false, false])

    stripe.value = true
    await nextTick()
    expectAlternating(ctx, 5)

    stripe.value = false
    await nextTick()
    expect(ctx.stripes()).toEqual([false, false, false, false, false])

    ctx.unmount()
  })

  it('非树形 expandable 表格展开后，展开行无斑马纹且数据行奇偶不变', async () => {
    const data = flatData.slice(0, 4)
    const ctx = mountTable({ data, columns, expandable: true }, { 'row:expand': () => 'expand' })
    expectAlternating(ctx, 4)

    ctx.host.querySelector<HTMLElement>('.u-table__expand-toggle')!.click()
    await nextTick()

    const rows = ctx.rows()
    expect(rows).toHaveLength(5)

    const expandIndex = rows.findIndex((tr) => tr.textContent?.includes('expand'))
    expect(expandIndex).toBe(1)
    expect(rows[expandIndex]!.classList.contains('is-stripe')).toBe(false)

    const dataStripes = rows
      .filter((_, i) => i !== expandIndex)
      .map((tr) => tr.classList.contains('is-stripe'))
    expect(dataStripes).toEqual([false, true, false, true])

    ctx.unmount()
  })

  it('普通平铺表格按行序交替', () => {
    const ctx = mountTable({ data: flatData, columns })
    expectAlternating(ctx, 5)
    ctx.unmount()
  })
})
