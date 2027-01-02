import type { Forest } from '@cat-kit/core'
import { toggleCascadeSubtree, type CascadeNode } from '@veltra/ui-shared'
import {
  computed,
  shallowRef,
  triggerRef,
  watch,
  type ComputedRef,
  type Ref,
  type ShallowRef
} from 'vue'

import type { CascadeProps, CascadeEmits } from '../../types'

interface CheckOptions {
  props: CascadeProps
  model: Ref<CascadeProps['modelValue']>
  emit: CascadeEmits
  dataMap: ComputedRef<Map<string, CascadeNode>>
  disabled: Ref<boolean>
  forest: ComputedRef<Forest<Record<string, any>, any>>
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
  const { props, model, emit, dataMap, disabled, forest, isUserActive, getPanelItemList } = options

  const hovered = shallowRef(false)

  const checkedSet = shallowRef(new Set<CascadeNode>())

  const allTags = computed(() => {
    const modelValue = model.value
    if (!props.multiple || !Array.isArray(modelValue)) return []

    return modelValue
      .map((k) => dataMap.value.get(k))
      .filter((option): option is CascadeNode => !!option)
  })

  const tags = computed(() => {
    if (disabled.value) return allTags.value
    return allTags.value.slice(0, Math.max(props.visibilityLimit ?? 0, 0))
  })

  function updateMultipleValue() {
    const checkedArr = Array.from(checkedSet.value)
    const targetValues = checkedArr.map((item) => item.value)
    const targetLabels = checkedArr.map((item) => item.label)
    const targetItems = checkedArr.map((item) => {
      const data = item.data as Record<string, any>
      return data ? Object.assign({}, data, { fullLabel: item.label }) : data
    })
    model.value = targetValues
    emit('update:label', targetLabels.length ? targetLabels : undefined)
    emit('change', targetItems, targetLabels.length ? targetLabels : undefined)
  }

  const restTag = computed(() => Math.max(allTags.value.length - tags.value.length, 0))

  function handleCloseTag(tag: CascadeNode) {
    checkedSet.value.delete(tag)
    updateMultipleValue()
  }

  function checkItem(item: CascadeNode, checked: boolean) {
    toggleCascadeSubtree(checkedSet.value, item, checked)

    triggerRef(checkedSet)

    updateMultipleValue()
  }

  watch(
    [() => props.multiple, model, forest],
    ([multiple]) => {
      if (!multiple || isUserActive()) return
      getPanelItemList(forest.value.roots)
      checkedSet.value = new Set(allTags.value)
    },
    { immediate: true }
  )

  return { hovered, tags, checkedSet, restTag, handleCloseTag, updateMultipleValue, checkItem }
}
