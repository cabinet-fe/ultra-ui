import { cloneVNode, type VNode } from 'vue'

/**
 * 从源 vnode 派生一份未挂载副本。
 * Vue 的 cloneVNode 会拷贝 el/component，同一源 vnode 渲两次会把实例从编辑控件抢走。
 */
export function forkUnmountedVNode(node: VNode, extra?: Record<string, unknown>): VNode {
  const forked = extra ? cloneVNode(node, extra) : cloneVNode(node)
  forked.el = null
  forked.component = null
  forked.anchor = null
  forked.suspense = null
  return forked
}
