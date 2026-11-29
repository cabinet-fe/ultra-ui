import type { BEMFactory } from '@veltra/utils'
import {
  createVNode,
  render,
  type Component,
  type DirectiveBinding,
  type ObjectDirective
} from 'vue'

import type { LoadingType } from './types'

export function createVLoading<Prefix extends 'u-' | 'um-'>(
  bem: BEMFactory<Prefix>,
  Loading: Component
): ObjectDirective<HTMLElement> {
  const loadingContainerCls = bem('loading').e('container')

  function renderLoading(el: HTMLElement, binding: DirectiveBinding) {
    el.classList.add(loadingContainerCls)
    render(createVNode(Loading, { type: binding.arg as LoadingType }), el)
  }

  function removeLoading(el: HTMLElement) {
    render(null, el)
    el.classList.remove(loadingContainerCls)
  }

  return {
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
}
