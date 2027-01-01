<template>
  <FormControl>
    <ul v-if="!readonly" v-bind="$attrs" :class="[cls.b, cls.m(size)]">
      <li v-if="!model?.length && creatable">
        <u-button style="width: 100%" :icon="Plus" @click="handleAdd(0)" :size :disabled>
          新增
        </u-button>
      </li>
      <li
        v-for="(item, index) of model"
        :key="rowKey(item)"
        :class="cls.e('item')"
        :style="itemStyle"
      >
        <slot :item="shallowReactive(item)" :index />
        <span :class="cls.e('actions')">
          <u-button :icon="Minus" circle :disabled :size @click="handleRemove(index)" />
          <u-button :icon="Plus" circle :disabled :size type="primary" @click="handleAdd(index)" />
        </span>
      </li>
    </ul>

    <ul v-else-if="model?.length" :class="[cls.b, cls.m(size)]">
      <li v-for="item of model" :key="rowKey(item)" :class="cls.e('item')">
        <span v-for="v in item">{{ v }}</span>
      </li>
    </ul>

    <template v-else>
      {{ FORM_EMPTY_CONTENT }}
    </template>
    <template #preview="{ value }">{{ formatRows(value) }}</template>
  </FormControl>
</template>

<script lang="ts" setup generic="GroupItem extends Record<string, any>">
import './style'
import { useFormControl } from '@veltra/compositions'
import { Minus, Plus } from '@veltra/icons/normal'
import { bem, FORM_EMPTY_CONTENT } from '@veltra/utils'
import { shallowReactive } from 'vue'

import type { GroupInputProps } from '../../types'
import { UButton } from '../button'

defineOptions({ name: 'UGroupInput', inheritAttrs: false })

const props = withDefaults(defineProps<GroupInputProps<GroupItem>>(), {
  disabled: undefined,
  readonly: undefined,
  creatable: true
})

// 默认插槽逐行渲染，作用域给出当前行数据与下标；泛型组件不声明时
// vue-tsc 会把 slots 推导成 `{}`，宿主写 `#default="{ item }"` 全部报错
defineSlots<{ default?(scope: { item: GroupItem; index: number }): any }>()

const localModel = defineModel<GroupItem[]>({ default: () => [] })
const { model, FormControl, size, disabled, readonly } = useFormControl(props, localModel)

const cls = bem('group-input')

const rowKeys = new WeakMap<GroupItem, symbol>()

function rowKey(item: GroupItem) {
  if (!rowKeys.has(item)) rowKeys.set(item, Symbol())
  return rowKeys.get(item)!
}

function formatRows(rows: GroupItem[]) {
  return rows.map((row) => Object.values(row).join(' ')).join('、')
}

function handleAdd(index: number) {
  const rows = model.value?.slice() ?? []
  rows.splice(index + 1, 0, {} as GroupItem)
  model.value = rows
}

function handleRemove(index: number) {
  model.value = model.value.filter((_, i) => i !== index)
}
</script>
