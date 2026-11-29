import { o } from '@cat-kit/core'
import { extractNormalVNodes } from '@veltra/utils'
import { useSlots, type VNode } from 'vue'

export type SlotRenderItem = {
  isFormItem: boolean
  formItemProps?: Record<string, any>
  node: VNode
  field?: string
  modelValue?: any
  /** v-for 身份：调用方 :key 优先，否则 type+field+出现次序 */
  renderKey: string | number | symbol
}

export interface NodeInterceptorOptions {
  /** 裸控件透传到自动 UFormItem 的 prop 名 */
  formItemKeys: readonly string[]
  /**
   * 同时读取 kebab-case，且缺省键不写入结果。
   * 关闭时只按原键取值，缺省键保留为 undefined。
   */
  resolveKebab?: boolean
}

function getVNodeTypeName(node: VNode): string {
  const type = node.type as { name?: string; __name?: string } | string
  if (typeof type === 'string') return type
  if (typeof type === 'object' && type) return type.name || type.__name || ''
  return ''
}

function pickFormItemProps(
  raw: Record<string, any>,
  keys: readonly string[],
  resolveKebab: boolean
): Record<string, any> {
  if (!resolveKebab) return o(raw).pick([...keys])

  const result: Record<string, any> = {}
  for (const key of keys) {
    const kebab = key.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`)
    const value = raw[key] ?? raw[kebab]
    if (value !== undefined) result[key] = value
  }
  return result
}

export function useNodeInterceptor(options: NodeInterceptorOptions): {
  getSlotsNodes: () => SlotRenderItem[] | null
} {
  const { formItemKeys, resolveKebab = false } = options
  const slots = useSlots()

  function getSlotsNodes() {
    const nodes = slots.default?.()
    if (!nodes?.length) return null

    const flattedNodes = extractNormalVNodes(nodes)

    const results: SlotRenderItem[] = []
    const seen = new Map<string, number>()

    let i = 0
    while (i < flattedNodes.length) {
      const node = flattedNodes[i]!
      i++

      const { props, type } = node
      const field = props?.field as string | undefined
      const isFormItem = (type as any)?.name === 'UFormItem'

      const formItemProps = pickFormItemProps(
        (props ?? {}) as Record<string, any>,
        formItemKeys,
        resolveKebab
      )

      let renderKey: string | number | symbol
      if (node.key != null) {
        renderKey = node.key
      } else {
        const base = `${getVNodeTypeName(node)}:${field ?? ''}`
        const n = seen.get(base) ?? 0
        seen.set(base, n + 1)
        renderKey = n === 0 ? `uform:${base}` : `uform:${base}#${n}`
      }

      results.push({
        isFormItem,
        formItemProps,
        node,
        field,
        modelValue: props?.['model-value'] ?? props?.modelValue,
        renderKey
      })
    }

    return results
  }

  return { getSlotsNodes }
}
