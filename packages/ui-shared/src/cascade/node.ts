import { shallowReactive } from 'vue'

export interface CascadeNodeShape {
  visible: boolean
  value: string
  label: string
  data: Record<string, any>
  index: number
  depth: number
  parent?: CascadeNodeShape
  children?: CascadeNodeShape[]
}

export interface CascadeNodeInit {
  data: Record<string, any>
  index: number
  depth: number
  value: string
  label: string
  parent?: unknown
}

export type CascadeNodeClass = new (options: CascadeNodeInit) => CascadeNodeShape

export interface CascadeForestSource {
  data: Record<string, any>[]
  childrenKey: string
  valueKey: string
  labelKey: string
  read: (data: Record<string, any>, key: string) => unknown
  Node: new (options: CascadeNodeInit) => unknown
}

/**
 * 级联节点类。TreeNode 由调用方注入，与该端 Forest 使用同一份 @cat-kit/core。
 */
export function createCascadeNodeClass(
  TreeNodeBase: new (
    data: Record<string, any>,
    index: number,
    depth: number,
    parent?: unknown
  ) => object
): CascadeNodeClass {
  class CascadeNode extends TreeNodeBase {
    visible = true
    value: string
    label: string
    declare data: Record<string, any>
    declare index: number
    declare depth: number
    declare parent?: CascadeNode
    declare children?: CascadeNode[]

    constructor(options: CascadeNodeInit) {
      const { data, index, depth, parent, value, label } = options
      super(data, index, depth, parent)
      this.value = value
      this.label = label
      return shallowReactive(this)
    }
  }

  return CascadeNode as CascadeNodeClass
}

/** 用同一套取值规则把选项数据建成级联森林 */
export function createCascadeForest<ForestResult>(
  ForestCtor: new (options: {
    data: Record<string, any>[]
    childrenKey: string
    createNode: (
      data: Record<string, any> | undefined,
      index: number,
      depth: number,
      forest: unknown,
      parent?: unknown
    ) => unknown
  }) => ForestResult,
  source: CascadeForestSource
): ForestResult {
  const { data, childrenKey, valueKey, labelKey, read, Node } = source
  return new ForestCtor({
    data,
    childrenKey,
    createNode: (datum, index, depth, _forest, parent) => {
      if (!datum) {
        return new Node({
          data: datum as unknown as Record<string, any>,
          index,
          depth,
          value: '',
          label: '',
          parent
        })
      }
      return new Node({
        data: datum,
        index,
        depth,
        value: (read(datum, valueKey) ?? '') as string,
        label: (read(datum, labelKey) ?? '') as string,
        parent
      })
    }
  })
}
