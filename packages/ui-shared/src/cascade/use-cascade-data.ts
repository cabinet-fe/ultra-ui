import { dfs, Forest, o, TreeNode } from '@cat-kit/core'
import { fieldKey } from '@veltra/utils'
import { computed, shallowReactive, type ComputedRef } from 'vue'

/** 级联节点：承载值、标签与过滤可见性 */
export class CascadeNode<T extends Record<string, any> = Record<string, any>> extends TreeNode<
  T,
  CascadeNode<T>
> {
  visible = true

  value: string
  label: string

  constructor(options: {
    data: Record<string, any>
    index: number
    depth: number
    value: string
    label: string
    parent?: CascadeNode<T>
  }) {
    const { data, index, depth, parent, value, label } = options
    super(data as T, index, depth, parent)
    this.value = value
    this.label = label

    return shallowReactive(this)
  }
}

/** 级联数据层所需的最小 props 结构 */
export interface CascadeDataProps {
  data?: Record<string, any>[]
  labelKey?: string
  valueKey?: string
  childrenKey?: string
}

export interface UseCascadeDataReturned {
  labelKey: ComputedRef<string>
  valueKey: ComputedRef<string>
  forest: ComputedRef<Forest<Record<string, any>, any>>
  dataMap: ComputedRef<Map<string, CascadeNode>>
}

/**
 * 级联纯数据层：派生字段键、森林结构与按 value 索引的节点映射。
 */
export function useCascadeData(props: CascadeDataProps): UseCascadeDataReturned {
  const labelKey = computed(() => fieldKey(props.labelKey, 'label'))
  const valueKey = computed(() => fieldKey(props.valueKey, 'value'))

  const forest = computed(() => {
    return new Forest<Record<string, any>, any>({
      data: props.data ?? [],
      childrenKey: props.childrenKey ?? 'children',
      createNode: (data, index, depth, _forest, parent) => {
        if (!data) {
          return new CascadeNode({ data, index, depth, value: '', label: '', parent })
        }

        return new CascadeNode({
          data,
          index,
          depth,
          value: o(data).get(valueKey.value) ?? '',
          label: o(data).get(labelKey.value) ?? '',
          parent
        })
      }
    })
  })

  const dataMap = computed(() => {
    const map = new Map<string, CascadeNode>()
    forest.value.dfs((node: CascadeNode) => {
      if (node.value !== undefined && node.value !== null && node.value !== '') {
        map.set(node.value, node)
      }
    })
    return map
  })

  return { labelKey, valueKey, forest, dataMap }
}

/** 获取从根节点到父节点的祖先数组（不含自身） */
export function getCascadeAncestors<T extends CascadeNode>(node: T): T[] {
  const ancestors: T[] = []
  let parent = node.parent as T | undefined
  while (parent) {
    ancestors.unshift(parent)
    parent = parent.parent as T | undefined
  }
  return ancestors
}

/** 获取从根节点到当前节点的 value 路径数组（含自身） */
export function getCascadePathKeys(node: CascadeNode): string[] {
  const keys: string[] = []
  let current: CascadeNode | undefined = node
  while (current) {
    keys.unshift(current.value)
    current = current.parent
  }
  return keys
}

/** 批量勾选或取消指定节点及其整棵子树（直接修改目标 Set，不耦合响应式触发） */
export function toggleCascadeSubtree(
  target: Set<CascadeNode>,
  node: CascadeNode,
  checked: boolean
): void {
  dfs(
    node as unknown as Record<string, unknown>,
    (item) => {
      if (checked) {
        target.add(item as unknown as CascadeNode)
      } else {
        target.delete(item as unknown as CascadeNode)
      }
    },
    'children'
  )
}
