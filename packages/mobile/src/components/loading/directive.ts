import { createVNode, render, type DirectiveBinding, type ObjectDirective } from 'vue'

import { bem } from '../../shared/bem'
import type { LoadingType } from '../../types/loading'
import LoadingComponent from './loading.vue'

const loadingCls = bem('loading')
const loadingContainerCls = loadingCls.e('container')

// 宿主的文本子节点变化时，Vue 会整体替换宿主内容（textContent），把已挂载的遮罩 DOM 抹掉；
// 旧 vnode 已与 DOM 脱节，仅靠 patch 不会补回来，必须先卸载再重挂
const hasMask = (el: HTMLElement) => el.getElementsByClassName(loadingCls.b).length > 0

function renderLoading(el: HTMLElement, binding: DirectiveBinding) {
  el.classList.add(loadingContainerCls)
  if (!hasMask(el)) render(null, el)

  const node = createVNode(LoadingComponent, { type: binding.arg as LoadingType })

  render(node, el)
}

function removeLoading(el: HTMLElement) {
  render(null, el)
  el.classList.remove(loadingContainerCls)
}
export const vLoading: ObjectDirective<HTMLElement> = {
  mounted(el, binding) {
    binding.value && renderLoading(el, binding)
  },

  updated(el, binding) {
    binding.value ? renderLoading(el, binding) : removeLoading(el)
  },

  unmounted(el) {
    removeLoading(el)
  }
}
