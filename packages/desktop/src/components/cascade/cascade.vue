<template>
  <FormControl>
    <u-dropdown
      v-if="!readonly"
      v-bind="$attrs"
      :class="[
        cls.b,
        bem.is('disabled', disabled),
        bem.is('multiple', multiple),
        cls.m(size),
        bem.is('focus', multiple && dropdownVisible)
      ]"
      :content-class="[cls.e('panel'), cls.em('panel', size)]"
      trigger="click"
      ref="dropdownRef"
      :disabled="disabled"
      width="auto"
      @mouseenter="hovered = true"
      @mouseleave="hovered = false"
      @update:visible="handleDropdownVisible"
    >
      <template #trigger>
        <u-input
          v-if="!multiple"
          :size="size"
          :disabled="disabled"
          :readonly="readonly"
          :placeholder="placeholder"
          :clearable="clearable"
          native-readonly
          :model-value="displayedValue"
          @clear="handleClear"
        >
          <template #suffix>
            <u-icon :class="cls.e('arrow')"><ArrowDown /></u-icon>
          </template>
        </u-input>

        <template v-if="multiple">
          <span :class="cls.e('placeholder')" v-show="!model?.length">
            {{ placeholder }}
          </span>

          <div v-if="model?.length" :class="cls.e('tags')">
            <u-tag
              v-for="tag of tags"
              :key="tag.value"
              :closable="!disabled"
              @close="handleCloseTag(tag)"
            >
              {{ tag.label }}
            </u-tag>
            <u-tag v-if="restTag"> {{ restTag }}+ </u-tag>
          </div>

          <u-icon
            v-if="clearable && model?.length && hovered && !disabled"
            :class="cls.e('clear')"
            @click.stop="handleClear"
          >
            <Close />
          </u-icon>

          <u-icon :class="cls.e('arrow')" v-else><ArrowDown /></u-icon>
        </template>
      </template>

      <template #content>
        <div v-if="filterable" :class="cls.e('panel-filter')">
          <u-input
            placeholder="输入关键字进行过滤"
            v-model="qs"
            :size="size"
            :readonly="readonly"
            clearable
          >
            <template #suffix>
              <u-icon><Search /></u-icon>
            </template>
          </u-input>
        </div>

        <div :class="cls.e('content')" v-if="panelItemList.length">
          <UCascadePanelItem
            v-for="({ nodes, key }, index) of panelItemList"
            :data="nodes"
            :key="key"
            :panel-index="index"
            :value="selectedNodeKeys[index]"
            @click="handleClick"
            @check="handleCheck"
          />
        </div>

        <div :class="cls.e('empty')" v-else>
          <UEmpty />
        </div>
      </template>
    </u-dropdown>

    <template v-else>
      <div :class="[cls.m(size)]" v-if="multiple">
        <div :class="cls.e('tags')">
          <ReadonlyTags :labels="getLabels(model)" :limit="readonlyVisibilityLimit" />
        </div>
      </div>
      <template v-else>
        {{ displayedValue || FORM_EMPTY_CONTENT }}
      </template>
    </template>
    <template #preview="{ value }">
      <ReadonlyTags v-if="multiple" :labels="getLabels(value)" :limit="readonlyVisibilityLimit" />
      <template v-else>{{ getSingleLabel(value) }}</template>
    </template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { Forest, o } from '@cat-kit/core'
import { useFormControl, useUserAction } from '@veltra/compositions'
import { ArrowDown, Close, Search } from '@veltra/icons/normal'
import { bem, fieldKey, FORM_EMPTY_CONTENT } from '@veltra/utils'
import { computed, provide, shallowRef, triggerRef, watch } from 'vue'

import type { CascadeProps, CascadeEmits, DropdownExposed } from '../../types'
import { ReadonlyTags } from '../_internal/readonly-tags'
import { UDropdown } from '../dropdown'
import { UEmpty } from '../empty'
import { UIcon } from '../icon'
import { UInput } from '../input'
import { UTag } from '../tag'
import UCascadePanelItem from './cascade-panel-item.vue'
import { CascadeDIKey } from './di'
import { CascadeNode } from './node'
import { useCheck } from './use-check'
import { useDataMap } from './use-data-map'
import { useSelect } from './use-select'

defineOptions({ name: 'UCascade', inheritAttrs: false })

const props = withDefaults(defineProps<CascadeProps>(), {
  labelKey: 'label',
  valueKey: 'value',
  placeholder: '请选择',
  separator: '/',
  clearable: true,
  disabled: undefined,
  readonly: undefined,
  childrenKey: 'children',
  filterable: false,
  data: () => [],
  visibilityLimit: 3,
  showFullPath: true
})

const emitEvent = defineEmits<CascadeEmits>()
const localModel = defineModel<CascadeProps['modelValue']>()
const { model, FormControl, size, disabled, readonly, emit } = useFormControl(
  props,
  localModel,
  emitEvent
)

const cls = bem('cascade')

const labelKey = computed(() => fieldKey(props.labelKey, 'label'))
const valueKey = computed(() => fieldKey(props.valueKey, 'value'))

const dropdownRef = shallowRef<DropdownExposed>()

const forest = computed(() => {
  return new Forest<Record<string, unknown>, any>({
    data: (props.data ?? []) as Record<string, unknown>[],
    childrenKey: props.childrenKey,
    createNode: (data, index, depth, _forest, parent) => {
      if (!data) {
        return new CascadeNode({ data, index, depth, value: '', label: '', parent })
      }

      return new CascadeNode({
        data,
        index,
        depth,
        value: o(data).get(valueKey.value) ?? '',
        label: o(data).get(labelKey.value) ?? '',
        parent
      })
    }
  })
})

const { dataMap } = useDataMap({ props, forest })

const { userAction, isUserActive } = useUserAction()

const {
  selectItem,
  updateSingleValue,
  panelItemList,
  getPanelItemList,
  createPanelItem,
  selectedNodeKeys
} = useSelect({ props, model, emit, dataMap, forest, isUserActive, dropdownRef })

const { hovered, tags, restTag, updateMultipleValue, handleCloseTag, checkItem, checkedSet } =
  useCheck({ props, model, forest, getPanelItemList, emit, dataMap, isUserActive, disabled })

function getLabels(values: CascadeProps['modelValue']) {
  if (!Array.isArray(values)) return []
  return values.map((value) => dataMap.value.get(value)?.label ?? value)
}

function getSingleLabel(value: CascadeProps['modelValue'], fallback?: string) {
  if (!value || typeof value !== 'string') return ''
  const { separator, showFullPath } = props
  if (!showFullPath) return dataMap.value.get(value)?.label ?? fallback ?? value
  const keys = value.split(separator)
  if (!dataMap.value.has(keys[keys.length - 1]!)) return fallback ?? value
  return keys.map((key) => dataMap.value.get(key)?.label ?? key).join(separator)
}

const displayedValue = computed(() => getSingleLabel(model.value, props.text))

const commitSingleSelect = userAction((item: CascadeNode) => {
  if (!props.strict) {
    updateSingleValue()
  } else if (!item.children?.length) {
    updateSingleValue()
  }
})

function handleClick(panelIndex: number, item: CascadeNode) {
  selectItem(panelIndex, item)

  if (!props.multiple) {
    commitSingleSelect(item)
  }
}

const handleCheck = userAction((item: CascadeNode, checked: boolean) => {
  checkItem(item, checked)
})

function handleClear() {
  if (props.multiple) {
    checkedSet.value.clear()
    triggerRef(checkedSet)
    updateMultipleValue()
  } else {
    selectedNodeKeys.value = []
    updateSingleValue()
  }

  emit('clear')
}

const qs = shallowRef<string>('')

const dropdownVisible = shallowRef(false)

const handleDropdownVisible = (visible: boolean) => {
  dropdownVisible.value = visible
  if (!visible) qs.value = ''
}

watch([qs, forest], ([qs, forest]) => {
  const { filterable } = props
  if (!filterable || !qs) {
    forest.dfs((node) => {
      node.visible = true
    })
    getPanelItemList(forest.roots)
    return
  }

  const cache = new Set<CascadeNode>()

  forest.dfs((node) => {
    if (node.label?.toLowerCase().includes(qs.toLowerCase())) {
      node.visible = true
      let parent = node.parent
      while (parent && !cache.has(parent)) {
        parent.visible = true
        cache.add(parent)
        parent = parent.parent
      }
    } else {
      node.visible = false
    }
  })

  panelItemList.value = [createPanelItem(forest.roots)]
})

provide(CascadeDIKey, { cls, size, disabled, readonly, cascadeProps: props, checkedSet })
</script>
