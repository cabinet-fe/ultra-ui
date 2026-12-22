import type { MarkdownNode, MarkdownRenderer } from 'smooth-mark'
import { defineComponent, type PropType, type VNodeChild } from 'vue'

/**
 * AST 节点级渲染隔离组件：依赖 (node, version, renderer) 三项引用/标量比较，
 * 闭合节点未变更时 Vue 直接跳过重渲染，流式追加不再触发长列表/长表格 O(N²) 抖动。
 */
export const NodeMemo = defineComponent({
  name: 'AiMarkdownNodeMemo',
  props: {
    node: { type: Object as PropType<MarkdownNode>, required: true },
    version: { type: Number, required: true },
    renderer: { type: Object as PropType<MarkdownRenderer<VNodeChild>>, required: true }
  },
  setup(props) {
    return () => props.renderer.renderNode(props.node)
  }
})
