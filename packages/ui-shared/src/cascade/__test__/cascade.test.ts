import { describe, expect, it } from 'vite-plus/test'

import {
  applyCascadeCheck,
  buildCascadeSingleChange,
  cascadeAncestorNodes,
  cascadeLabelMatches,
  cascadePathKeys,
  cascadeVisibleTagLimit,
  describeCascadeSelection,
  indexCascadeNodes,
  resolveCascadeDisplayedValue
} from '../logic'
import { createCascadeForest, createCascadeNodeClass } from '../node'

class TreeNodeBase {
  data: Record<string, any>
  index: number
  depth: number
  parent?: TreeNodeBase
  children?: TreeNodeBase[]

  constructor(data: Record<string, any>, index: number, depth: number, parent?: unknown) {
    this.data = data
    this.index = index
    this.depth = depth
    this.parent = parent as TreeNodeBase | undefined
  }
}

const CascadeNode = createCascadeNodeClass(TreeNodeBase)

function read(data: Record<string, any>, key: string) {
  return data[key]
}

describe('cascade node', () => {
  it('写入展示字段，默认可见', () => {
    const node = new CascadeNode({
      data: { label: '杭州', value: 'hangzhou' },
      index: 0,
      depth: 1,
      value: 'hangzhou',
      label: '杭州'
    })

    expect(node.visible).toBe(true)
    expect(node.value).toBe('hangzhou')
    expect(node.label).toBe('杭州')
    expect(node.data).toEqual({ label: '杭州', value: 'hangzhou' })
  })

  it('按 valueKey / labelKey 建节点，空数据值为空串', () => {
    const forest = createCascadeForest(
      class {
        roots: unknown[]
        constructor(options: {
          data: Record<string, any>[]
          createNode: (
            data: Record<string, any> | undefined,
            index: number,
            depth: number
          ) => unknown
        }) {
          this.roots = [
            options.createNode(undefined, 0, 0),
            ...options.data.map((item, index) => options.createNode(item, index, 0))
          ]
        }
      },
      {
        data: [{ label: '浙江', value: 'zj', extra: 1 }],
        childrenKey: 'children',
        valueKey: 'value',
        labelKey: 'label',
        read,
        Node: CascadeNode
      }
    )

    const [empty, node] = forest.roots as Array<{ value: string; label: string; visible: boolean }>
    expect(empty?.value).toBe('')
    expect(empty?.label).toBe('')
    expect(node?.value).toBe('zj')
    expect(node?.label).toBe('浙江')
    expect(node?.visible).toBe(true)
  })
})

describe('cascade logic', () => {
  const nodes = [
    {
      data: { value: 'zj' },
      value: 'zj',
      label: '浙江',
      children: [
        {
          data: { value: 'hz' },
          value: 'hz',
          label: '杭州',
          children: [{ data: { value: 'xh' }, value: 'xh', label: '西湖', children: [] }]
        }
      ]
    }
  ]

  const leaf = nodes[0]!.children![0]!.children![0]!
  const city = nodes[0]!.children![0]!
  const root = nodes[0]!
  leaf.parent = city
  city.parent = root

  const forest = {
    dfs(visit: (node: (typeof nodes)[number]) => void) {
      const walk = (node: (typeof nodes)[number]) => {
        visit(node)
        node.children?.forEach((child) => walk(child as (typeof nodes)[number]))
      }
      nodes.forEach(walk)
    }
  }

  it('索引跳过 null，保留空串以外的值', () => {
    const map = indexCascadeNodes(
      {
        dfs(visit) {
          visit({ data: { value: 'a' } })
          visit({ data: { value: '' } })
          visit({ data: { value: null } })
          visit({ data: {} })
        }
      },
      (data) => data.value
    )
    expect([...map.keys()]).toEqual(['a', ''])
  })

  it('解析单选展示文案', () => {
    const map = indexCascadeNodes(forest, (data) => data.value)
    const shared = {
      separator: '/',
      hasValue: (value: string) => map.has(value),
      labelOf: (value: string) => map.get(value)?.label
    }
    expect(resolveCascadeDisplayedValue({ ...shared, modelValue: '', showFullPath: true })).toBe('')
    expect(
      resolveCascadeDisplayedValue({ ...shared, modelValue: 'zj/hz/xh', showFullPath: true })
    ).toBe('浙江/杭州/西湖')
    expect(
      resolveCascadeDisplayedValue({
        ...shared,
        modelValue: 'zj/missing',
        showFullPath: true,
        text: '旧路径'
      })
    ).toBe('旧路径')
    expect(
      resolveCascadeDisplayedValue({
        ...shared,
        modelValue: 'xh',
        showFullPath: false,
        text: '旧路径'
      })
    ).toBe('西湖')
    expect(
      resolveCascadeDisplayedValue({
        ...shared,
        modelValue: 'gone',
        showFullPath: false,
        text: '旧值'
      })
    ).toBe('旧值')
  })

  it('祖先链与 value 路径', () => {
    expect(cascadeAncestorNodes(leaf).map((node) => node.value)).toEqual(['zj', 'hz'])
    expect(cascadePathKeys(leaf)).toEqual(['zj', 'hz', 'xh'])
  })

  it('关键字匹配忽略大小写', () => {
    expect(cascadeLabelMatches('HangZhou', 'hang')).toBe(true)
    expect(cascadeLabelMatches('杭州', '杭')).toBe(true)
    expect(cascadeLabelMatches(undefined, 'a')).toBe(false)
  })

  it('勾选写入节点与后代，取消时移除', () => {
    const set = new Set<(typeof nodes)[number]>()
    applyCascadeCheck(set, city, true, 'children')
    expect([...set].map((node) => node.value)).toEqual(['hz', 'xh'])
    applyCascadeCheck(set, city, false, 'children')
    expect(set.size).toBe(0)
  })

  it('标签上限：负数归零，禁用时展示全部', () => {
    expect(cascadeVisibleTagLimit(3, 5, false)).toBe(3)
    expect(cascadeVisibleTagLimit(-1, 5, false)).toBe(0)
    expect(cascadeVisibleTagLimit(1, 5, true)).toBe(5)
  })

  it('单选提交区分完整路径与叶子，多选汇总标签', () => {
    const single = buildCascadeSingleChange({
      showFullPath: true,
      separator: '/',
      keys: ['zj', 'hz', 'xh'],
      labels: ['浙江', '', '西湖'],
      leafData: { value: 'xh' },
      skipEmptyLabels: true
    })
    expect(single).toEqual({
      value: 'zj/hz/xh',
      label: '浙江/西湖',
      item: { value: 'xh', fullLabel: '浙江/西湖' }
    })

    const leafOnly = buildCascadeSingleChange({
      showFullPath: false,
      separator: '/',
      keys: ['zj', 'xh'],
      labels: ['浙江', '西湖'],
      leafData: { value: 'xh' }
    })
    expect(leafOnly.value).toBe('xh')
    expect(leafOnly.label).toBe('西湖')

    expect(describeCascadeSelection([])).toEqual({ values: [], labels: undefined, items: [] })
    expect(
      describeCascadeSelection([{ value: 'xh', label: '西湖', data: { value: 'xh' } }])
    ).toEqual({ values: ['xh'], labels: ['西湖'], items: [{ value: 'xh', fullLabel: '西湖' }] })
  })
})
