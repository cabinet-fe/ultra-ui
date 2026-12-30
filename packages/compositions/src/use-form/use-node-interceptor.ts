import { extractNormalVNodes } from '@veltra/utils'
import { cloneVNode, useSlots, type VNode } from 'vue'

export type SlotRenderItem = {
  isFormItem: boolean
  formItemProps?: Record<string, any>
  node: VNode
  field?: string
  modelValue?: any
  /** v-for 身份：调用方 :key 优先，否则 type+field+出现次序 */
  renderKey: string | number | symbol
}

const FORM_ITEM_KEYS = [
  'label',
  'labelPosition',
  'labelWidth',
  'size',
  'rules',
  'span',
  'tips',
  'readonly',
  'field'
] as const

const KEY_PAIRS = FORM_ITEM_KEYS.map(
  (k) => [k, k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] as const
)

function getVNodeTypeName(node: VNode): string {
  const type = node.type as { name?: string; __name?: string } | string
  if (typeof type === 'string') return type
  return type && typeof type === 'object' ? type.name || type.__name || '' : ''
}

/** 派生未挂载 VNode 副本；清空挂载态与 ref，防止预览节点抢走编辑控件实例或 ref */
export function forkUnmountedVNode(node: VNode, extra?: Record<string, unknown>): VNode {
  const forked = extra ? cloneVNode(node, extra) : cloneVNode(node)
  forked.el = forked.component = forked.anchor = forked.suspense = forked.ref = null
  return forked
}

export function useNodeInterceptor(): { getSlotsNodes: () => SlotRenderItem[] | null } {
  const slots = useSlots()

  function getSlotsNodes() {
    const nodes = slots.default?.()
    if (!nodes?.length) return null

    const seen = new Map<string, number>()

    return extractNormalVNodes(nodes).map((node) => {
      const raw = (node.props ?? {}) as Record<string, any>
      const field = raw.field as string | undefined
      const formItemProps: Record<string, any> = {}

      for (const [camel, kebab] of KEY_PAIRS) {
        const value = raw[camel] ?? raw[kebab]
        if (value !== undefined) formItemProps[camel] = value
      }

      let renderKey: string | number | symbol
      if (node.key != null) {
        renderKey = node.key
      } else {
        const base = `${getVNodeTypeName(node)}:${field ?? ''}`
        const n = seen.get(base) ?? 0
        seen.set(base, n + 1)
        renderKey = n === 0 ? `uform:${base}` : `uform:${base}#${n}`
      }

      return {
        isFormItem: (node.type as any)?.name === 'UFormItem',
        formItemProps,
        node,
        field,
        modelValue: raw['model-value'] ?? raw.modelValue,
        renderKey
      }
    })
  }

  return { getSlotsNodes }
}
