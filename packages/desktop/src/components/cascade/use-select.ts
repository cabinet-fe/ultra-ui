import {
  buildCascadeSingleChange,
  cascadePathKeys,
  resolveCascadeDisplayedValue
} from '@veltra/ui-shared/cascade/logic.js'
import { createIncrease } from '@veltra/utils'
import {
  computed,
  nextTick,
  shallowRef,
  triggerRef,
  watch,
  type ComputedRef,
  type Ref,
  type ShallowRef
} from 'vue'

import type {
  CascadeProps,
  CascadeEmits,
  CascadeNode,
  DropdownExposed,
  PanelItem
} from '../../types'

interface SelectOptions {
  props: CascadeProps
  emit: CascadeEmits
  isUserActive: () => boolean
  forest: Ref<{ roots: CascadeNode[] }>
  dataMap: Ref<Map<string, CascadeNode>>
  dropdownRef: Ref<DropdownExposed | undefined>
}

interface UseSelectReturned {
  displayedValue: ComputedRef<string | undefined>
  selectItem: (panelIndex: number, item: CascadeNode) => void
  selectedNodeKeys: ShallowRef<string[]>
  updateSingleValue: () => void
  initSingleSelect: () => void
  panelItemList: ShallowRef<PanelItem[]>
  getPanelItemList: (data?: CascadeNode[]) => void
  setPanelItem: (panelIndex: number, panelData?: CascadeNode[]) => void
  createPanelItem: (nodes: CascadeNode[]) => PanelItem
}

export function useSelect(options: SelectOptions): UseSelectReturned {
  const { props, emit, dataMap, isUserActive, dropdownRef, forest } = options

  const selectedNodeKeys = shallowRef<string[]>([])

  const panelItemList = shallowRef<PanelItem[]>([])
  const uid = createIncrease()
  function createPanelItem(nodes: CascadeNode[]): PanelItem {
    return { key: uid(), nodes: nodes.filter((node) => node.visible) }
  }

  const displayedValue = computed(() => {
    const { modelValue, separator, showFullPath } = props
    return resolveCascadeDisplayedValue({
      modelValue,
      separator: separator ?? '/',
      showFullPath: !!showFullPath,
      text: props.text,
      hasValue: (value) => dataMap.value.has(value),
      labelOf: (value) => dataMap.value.get(value)?.label
    })
  })

  function getPanelItemList(data?: CascadeNode[]) {
    const _panelItemList: Array<PanelItem> = []
    if (!data?.length) return panelItemList
    _panelItemList.push(createPanelItem(data))

    selectedNodeKeys.value.slice(0, -1).forEach((key) => {
      const node = dataMap.value.get(key)
      node?.children?.length && _panelItemList.push(createPanelItem(node.children))
    })

    panelItemList.value = _panelItemList
  }

  function setPanelItem(panelIndex: number, panelData?: CascadeNode[]) {
    if (panelData?.length) {
      panelItemList.value[panelIndex + 1] = createPanelItem(panelData)
      panelItemList.value.splice(panelIndex + 2)
    } else {
      panelItemList.value.splice(panelIndex + 1)
    }

    triggerRef(panelItemList)
  }

  function updateSingleValue() {
    const { separator, showFullPath } = props
    const keys = selectedNodeKeys.value
    const labels = keys.map((key) => dataMap.value.get(key)?.label)
    const leafKey = keys.length ? keys[keys.length - 1] : undefined
    const leafNode = leafKey ? dataMap.value.get(leafKey) : undefined
    const change = buildCascadeSingleChange({
      showFullPath: !!showFullPath,
      separator: separator ?? '/',
      keys,
      labels,
      leafData: leafNode?.data,
      skipEmptyLabels: true
    })

    emit('update:modelValue', change.value)
    emit('update:label', change.label)
    emit('change', change.item, change.label)
  }

  function selectItem(panelIndex: number, item: CascadeNode) {
    selectedNodeKeys.value[panelIndex] = item.value
    selectedNodeKeys.value.splice(panelIndex + 1)
    triggerRef(selectedNodeKeys)

    setPanelItem(panelIndex, item.children)

    nextTick(() => {
      dropdownRef.value?.updateDropdown()
    })

    if (!item.children?.length && !props.multiple) {
      dropdownRef.value?.close()
    }
  }

  function initSingleSelect() {
    const { modelValue, separator, showFullPath } = props

    if (modelValue && typeof modelValue === 'string') {
      let keys: string[]
      if (showFullPath) {
        keys = modelValue.split(separator ?? '/')
      } else {
        const leaf = dataMap.value.get(modelValue)
        keys = leaf ? cascadePathKeys(leaf) : [modelValue]
      }
      selectedNodeKeys.value = keys
      getPanelItemList(forest.value.roots)
    } else {
      selectedNodeKeys.value = []
      getPanelItemList(forest.value.roots)
    }
  }

  watch(
    [() => props.multiple, () => props.modelValue, forest],
    ([multiple]) => {
      if (multiple || isUserActive()) return
      initSingleSelect()
    },
    { immediate: true }
  )

  return {
    displayedValue,
    selectItem,
    selectedNodeKeys,
    updateSingleValue,
    initSingleSelect,
    panelItemList,
    getPanelItemList,
    setPanelItem,
    createPanelItem
  }
}
