export interface CascadeSelectionNode {
  value: string
  label: string
  data?: Record<string, any>
}

/** 按 valueKey 建立值到节点的索引。null / undefined 不入表 */
export function indexCascadeNodes<Node extends { data: Record<string, any> }>(
  forest: { dfs: (visit: (node: Node) => void) => void },
  readValue: (data: Record<string, any>) => unknown
): Map<string, Node> {
  const map = new Map<string, Node>()
  forest.dfs((node) => {
    const value = readValue(node.data)
    if (value !== null && value !== undefined) map.set(value as string, node)
  })
  return map
}

/** 单选展示文案。完整路径末级未命中时整段回退 text */
export function resolveCascadeDisplayedValue(options: {
  modelValue: unknown
  separator: string
  showFullPath: boolean
  text?: string
  hasValue: (value: string) => boolean
  labelOf: (value: string) => string | undefined
}): string {
  const { modelValue, separator, showFullPath, text, hasValue, labelOf } = options
  if (!modelValue || typeof modelValue !== 'string') return ''

  if (showFullPath) {
    const keys = modelValue.split(separator)
    const leaf = keys[keys.length - 1]
    if (leaf === undefined || !hasValue(leaf)) return text ?? modelValue
    return keys.map((key) => labelOf(key) ?? key).join(separator)
  }

  return labelOf(modelValue) ?? text ?? modelValue
}

/** 从父节点走到根，不含自身 */
export function cascadeAncestorNodes<T extends { parent?: T }>(node: T): T[] {
  const result: T[] = []
  let parent = node.parent
  while (parent) {
    result.unshift(parent)
    parent = parent.parent
  }
  return result
}

interface CascadePathNode {
  value: string
  parent?: CascadePathNode
}

/** 从根到自身的 value 路径 */
export function cascadePathKeys(node: CascadePathNode): string[] {
  const keys: string[] = []
  let current: CascadePathNode | undefined = node
  while (current) {
    keys.unshift(current.value)
    current = current.parent
  }
  return keys
}

export function cascadeLabelMatches(label: string | undefined, keyword: string): boolean {
  return !!label?.toLowerCase().includes(keyword.toLowerCase())
}

/**
 * 勾选或取消节点及其后代。遍历顺序与深度优先一致，Set 插入顺序因此稳定。
 */
export function applyCascadeCheck<T extends Record<string, any>>(
  set: Set<T>,
  node: T,
  checked: boolean,
  childrenKey: string
) {
  const stack: T[] = [node]
  while (stack.length) {
    const current = stack.pop()
    if (!current) continue
    if (checked) set.add(current)
    else set.delete(current)
    const children = current[childrenKey]
    if (!Array.isArray(children)) continue
    for (let i = children.length - 1; i >= 0; i--) stack.push(children[i] as T)
  }
}

/** 触发器上最多展示的标签数。未传上限时不截断；禁用或只读时展示全部 */
export function cascadeVisibleTagLimit(
  visibilityLimit: number | undefined,
  total: number,
  showAll: boolean
) {
  if (showAll || visibilityLimit === undefined) return total
  return visibilityLimit < 0 ? 0 : visibilityLimit
}

export function buildCascadeSingleChange(options: {
  showFullPath: boolean
  separator: string
  keys: readonly string[]
  labels: ReadonlyArray<string | undefined>
  leafData?: Record<string, any>
  /** desktop 拼接完整路径时丢掉空 label */
  skipEmptyLabels?: boolean
}): { value?: string; label?: string; item?: Record<string, any> & { fullLabel?: string } } {
  const { showFullPath, separator, keys, labels, leafData, skipEmptyLabels } = options
  const leafKey = keys.length ? keys[keys.length - 1] : undefined
  const leafLabel = labels.length ? labels[labels.length - 1] : undefined
  const value = showFullPath ? (keys.length ? keys.join(separator) : undefined) : leafKey
  const pathLabels = skipEmptyLabels ? labels.filter((item): item is string => !!item) : labels
  const label = showFullPath ? pathLabels.join(separator) : leafLabel
  const item = leafData ? { ...leafData, fullLabel: label } : undefined
  return { value, label, item }
}

export function describeCascadeSelection(nodes: readonly CascadeSelectionNode[]): {
  values: string[]
  labels: string[] | undefined
  items: (Record<string, any> & { fullLabel?: string })[]
} {
  const labels = nodes.map((node) => node.label)
  return {
    values: nodes.map((node) => node.value),
    labels: labels.length ? labels : undefined,
    items: nodes.map((node) => ({ ...node.data, fullLabel: node.label }))
  }
}
