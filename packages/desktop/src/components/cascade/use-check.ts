import {
  applyCascadeCheck,
  cascadeVisibleTagLimit,
  describeCascadeSelection
} from '@veltra/ui-shared/cascade/logic.js'
import {
  computed,
  shallowRef,
  triggerRef,
  watch,
  type ComputedRef,
  type Ref,
  type ShallowRef
} from 'vue'

import type { CascadeProps, CascadeEmits, CascadeNode } from '../../types'

interface CheckOptions {
  props: CascadeProps
  emit: CascadeEmits
  dataMap: ShallowRef<Map<string, CascadeNode>>
  disabled: Ref<boolean>
  readonly: Ref<boolean>
  forest: Ref<unknown>
  isUserActive: () => boolean
  getPanelItemList: (data?: CascadeNode[]) => void
}

interface UseCheckReturned {
  hovered: ShallowRef<boolean>
  tags: ComputedRef<CascadeNode[]>
  checkedSet: ShallowRef<Set<CascadeNode>>
  restTag: ComputedRef<number>
  handleCloseTag: (tag: CascadeNode) => void
  updateMultipleValue: () => void
  checkItem: (item: CascadeNode, checked: boolean) => void
}

export function useCheck(options: CheckOptions): UseCheckReturned {
  const { props, emit, dataMap, disabled, readonly, forest, isUserActive, getPanelItemList } =
    options

  const hovered = shallowRef(false)

  const checkedSet = shallowRef(new Set<CascadeNode>())

  const tags = computed(() => {
    const { modelValue, multiple } = props
    let tags: CascadeNode[] = []

    if (!multiple || !Array.isArray(modelValue)) return tags

    const visibilityLimit = cascadeVisibleTagLimit(
      props.visibilityLimit,
      modelValue.length,
      disabled.value || readonly.value
    )

    modelValue.slice(0, visibilityLimit).forEach((k) => {
      const option = dataMap.value.get(k)
      option && tags.push(option)
    })

    return tags
  })

  function updateMultipleValue() {
    const selected = describeCascadeSelection(Array.from(checkedSet.value))
    emit('update:modelValue', selected.values)
    emit('update:label', selected.labels)
    emit('change', selected.items, selected.labels)
  }

  const restTag = computed(() => {
    const { visibilityLimit, modelValue } = props

    return Math.max((modelValue?.length ?? 0) - visibilityLimit!, 0)
  })

  function handleCloseTag(tag: CascadeNode) {
    checkedSet.value.delete(tag)
    updateMultipleValue()
  }

  function checkItem(item: CascadeNode, checked: boolean) {
    applyCascadeCheck(checkedSet.value, item, checked, props.childrenKey ?? 'children')
    triggerRef(checkedSet)
    updateMultipleValue()
  }

  function initMultipleCheck() {
    const { modelValue } = props
    getPanelItemList()
    if (Array.isArray(modelValue)) {
      checkedSet.value = new Set(modelValue.map((v) => dataMap.value.get(v)!))
    }
  }

  watch(
    [() => props.multiple, () => props.modelValue, forest],
    ([multiple]) => {
      if (!multiple || isUserActive()) return
      initMultipleCheck()
    },
    { immediate: false }
  )

  return { hovered, tags, checkedSet, restTag, handleCloseTag, updateMultipleValue, checkItem }
}
