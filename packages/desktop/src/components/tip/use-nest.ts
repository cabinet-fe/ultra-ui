import type { InjectionKey, Ref } from 'vue'
import { computed, inject, onBeforeUnmount, provide, shallowReactive } from 'vue'

interface NestChild {
  visible: Ref<boolean>
  contains: (node: Node) => boolean
}

const TipNestDIKey: InjectionKey<{
  addChild(child: NestChild): void
  removeChild(child: NestChild): void
}> = Symbol('TipNestDIKey')

export function useNest(
  visible: Ref<boolean | undefined> | { __v_isRef: boolean; value: boolean },
  contentRef?: Ref<HTMLElement | undefined>
): { visible: Ref<boolean>; containsChild: (node: Node) => boolean } {
  const children = shallowReactive(new Set<NestChild>())
  const anyChildrenVisible = computed(() =>
    Array.from(children).some((child) => child.visible.value)
  )
  const tipVisible = computed(() => Boolean(visible.value) || anyChildrenVisible.value)

  const containsChild = (node: Node): boolean =>
    Array.from(children).some((child) => child.contains(node))

  const self: NestChild = {
    visible: tipVisible,
    contains: (node) => Boolean(contentRef?.value?.contains(node)) || containsChild(node)
  }

  provide(TipNestDIKey, {
    addChild: (child) => children.add(child),
    removeChild: (child) => children.delete(child)
  })

  const parent = inject(TipNestDIKey, undefined)
  parent?.addChild(self)

  onBeforeUnmount(() => {
    parent?.removeChild(self)
  })

  return { visible: tipVisible, containsChild }
}
