import { describe, expect, it } from 'vite-plus/test'
import { effectScope, isReactive, nextTick, reactive, watchEffect } from 'vue'

import {
  CascadeNode,
  getCascadeAncestors,
  getCascadePathKeys,
  toggleCascadeSubtree,
  useCascadeData,
  type CascadeDataProps
} from '../use-cascade-data'

const TREE_DATA = [
  {
    label: '浙江省',
    value: 'zj',
    children: [
      {
        label: '杭州市',
        value: 'hz',
        children: [
          { label: '西湖区', value: 'xh' },
          { label: '余杭区', value: 'yh' }
        ]
      },
      { label: '宁波市', value: 'nb' }
    ]
  },
  { label: '江苏省', value: 'js', children: [{ label: '南京市', value: 'nj' }] }
]

describe('useCascadeData', () => {
  it('按默认字段构建 forest 与 dataMap，并忽略 null / undefined / 空串 value', () => {
    const scope = effectScope()
    const props = reactive<CascadeDataProps>({
      data: [
        ...TREE_DATA,
        { label: '空字符串', value: '' },
        { label: '缺省值' },
        { label: 'null 值', value: null }
      ]
    })

    try {
      const { labelKey, valueKey, forest, dataMap } = scope.run(() => useCascadeData(props))!

      expect(labelKey.value).toBe('label')
      expect(valueKey.value).toBe('value')
      expect(forest.value.roots).toHaveLength(5)
      expect(forest.value.roots[0]).toBeInstanceOf(CascadeNode)

      expect(dataMap.value.size).toBe(7)
      expect(dataMap.value.get('xh')?.label).toBe('西湖区')
      expect(dataMap.value.get('zj')?.children).toHaveLength(2)
      expect(dataMap.value.has('')).toBe(false)
    } finally {
      scope.stop()
    }
  })

  it('支持嵌套 labelKey / valueKey、自定义 childrenKey 与响应式数据更新', () => {
    const scope = effectScope()
    const props = reactive<CascadeDataProps>({
      labelKey: 'meta.title',
      valueKey: 'meta.id',
      childrenKey: 'items',
      data: [
        { meta: { title: '华东', id: 'east' }, items: [{ meta: { title: '上海', id: 'sh' } }] }
      ]
    })

    try {
      const { forest, dataMap } = scope.run(() => useCascadeData(props))!
      expect(forest.value.roots).toHaveLength(1)
      expect(dataMap.value.get('east')?.label).toBe('华东')
      expect(dataMap.value.get('sh')?.parent?.value).toBe('east')

      props.data = [{ meta: { title: '华南', id: 'south' } }]
      expect(dataMap.value.has('east')).toBe(false)
      expect(dataMap.value.get('south')?.label).toBe('华南')
    } finally {
      scope.stop()
    }
  })

  it('CascadeNode 构造返回浅响应式实例，visible 变更可触发响应式追踪', async () => {
    const scope = effectScope()
    const props = reactive<CascadeDataProps>({ data: TREE_DATA })

    try {
      const { dataMap } = scope.run(() => useCascadeData(props))!
      const node = dataMap.value.get('zj')!
      expect(isReactive(node)).toBe(true)

      const observed: boolean[] = []
      scope.run(() => {
        watchEffect(() => {
          observed.push(node.visible)
        })
      })

      expect(observed).toEqual([true])
      node.visible = false
      await nextTick()
      expect(observed).toEqual([true, false])
    } finally {
      scope.stop()
    }
  })
})

describe('cascade 树工具函数', () => {
  it('getCascadeAncestors 返回不含自身的祖先数组（从根到父）', () => {
    const scope = effectScope()
    try {
      const { dataMap } = scope.run(() => useCascadeData({ data: TREE_DATA }))!
      const root = dataMap.value.get('zj')!
      const mid = dataMap.value.get('hz')!
      const leaf = dataMap.value.get('xh')!

      expect(getCascadeAncestors(root)).toEqual([])
      expect(getCascadeAncestors(mid).map((n) => n.value)).toEqual(['zj'])
      expect(getCascadeAncestors(leaf).map((n) => n.value)).toEqual(['zj', 'hz'])
    } finally {
      scope.stop()
    }
  })

  it('getCascadePathKeys 返回含自身从根到叶的 value 路径数组', () => {
    const scope = effectScope()
    try {
      const { dataMap } = scope.run(() => useCascadeData({ data: TREE_DATA }))!
      expect(getCascadePathKeys(dataMap.value.get('zj')!)).toEqual(['zj'])
      expect(getCascadePathKeys(dataMap.value.get('xh')!)).toEqual(['zj', 'hz', 'xh'])
    } finally {
      scope.stop()
    }
  })

  it('toggleCascadeSubtree 批量勾选与取消整棵子树，兼容自定义 childrenKey', () => {
    const scope = effectScope()
    try {
      const { dataMap } = scope.run(() => useCascadeData({ data: TREE_DATA }))!
      const target = new Set<CascadeNode>()
      const hz = dataMap.value.get('hz')!
      const nb = dataMap.value.get('nb')!

      target.add(nb)
      toggleCascadeSubtree(target, hz, true)
      expect([...target].map((n) => n.value)).toEqual(['nb', 'hz', 'xh', 'yh'])

      toggleCascadeSubtree(target, hz, false)
      expect([...target].map((n) => n.value)).toEqual(['nb'])

      // Forest 使用自定义 childrenKey 构建时，节点子节点挂在 node.children 上
      const custom = scope.run(() =>
        useCascadeData({
          childrenKey: 'items',
          data: [{ label: '父', value: 'p', items: [{ label: '子', value: 'c' }] }]
        })
      )!
      const customSet = new Set<CascadeNode>()
      toggleCascadeSubtree(customSet, custom.dataMap.value.get('p')!, true)
      expect([...customSet].map((n) => n.value)).toEqual(['p', 'c'])
    } finally {
      scope.stop()
    }
  })

  it('节点 value 为数字 0 时仍正确收入 dataMap', () => {
    const scope = effectScope()
    try {
      const { dataMap } = scope.run(() => useCascadeData({ data: [{ label: '零', value: 0 }] }))!
      expect(dataMap.value.get(0 as unknown as string)?.label).toBe('零')
    } finally {
      scope.stop()
    }
  })
})
