<template>
  <ul v-if="!readonly" v-bind="$attrs" :class="[cls.b, cls.m(size)]">
    <li v-if="isEmpty && creatable">
      <u-button style="width: 100%" :icon="Plus" @click="handleAdd(0)" :size="size">
        新增
      </u-button>
    </li>
    <li v-for="(item, index) of items" :key="item.id" :class="cls.e('item')" :style="itemStyle">
      <slot v-bind="{ item: item.data, index }" />
      <span :class="cls.e('actions')">
        <u-button
          :icon="Minus"
          circle
          :disabled="disabled"
          :size="size"
          @click="handleRemove(index)"
        />
        <u-button
          :icon="Plus"
          circle
          :disabled="disabled"
          :size="size"
          type="primary"
          @click="handleAdd(index)"
        />
      </span>
    </li>
  </ul>

  <template v-else-if="items?.length">
    <ul :class="[cls.b, cls.m(size)]">
      <li v-for="item of items" :key="item.id" :class="cls.e('item')">
        <span v-for="v in item.data">{{ v }}</span>
      </li>
    </ul>
  </template>

  <template v-else>
    {{ FORM_EMPTY_CONTENT }}
  </template>
</template>

<script lang="ts" setup generic="GroupItem extends Record<string, any>">
import './style'
import { useFormFallbackProps } from '@veltra/compositions'
import { Minus, Plus } from '@veltra/icons/normal'
import { bem, FORM_EMPTY_CONTENT } from '@veltra/utils'
import { injectFormContext } from '@veltra/utils'
import { computed } from 'vue'

import type { GroupInputEmits, GroupInputProps } from '../../types'
import { UButton } from '../button'
import { useGroupItems } from './use-group-items'

defineOptions({ name: 'UGroupInput', inheritAttrs: false })

const props = withDefaults(defineProps<GroupInputProps<GroupItem>>(), {
  modelValue: () => [],
  disabled: undefined,
  readonly: undefined,
  creatable: true
})

const emit = defineEmits<GroupInputEmits>()

// 默认插槽逐行渲染，作用域给出当前行数据与下标；泛型组件不声明时
// vue-tsc 会把 slots 推导成 `{}`，宿主写 `#default="{ item }"` 全部报错
defineSlots<{ default?(scope: { item: GroupItem; index: number }): any }>()

const cls = bem('group-input')

const { formProps } = injectFormContext()
const { disabled, size, readonly } = useFormFallbackProps([formProps ?? {}, props], {
  size: 'default',
  disabled: false,
  readonly: false
})

const { items, createItem, runByEvent } = useGroupItems({ props, emit })

const isEmpty = computed(() => {
  return !items.value.length
})

function handleAdd(index: number) {
  runByEvent(() => {
    items.value = [
      ...items.value.slice(0, index + 1),
      createItem({}),
      ...items.value.slice(index + 1)
    ]
  })
}

function handleRemove(index: number) {
  runByEvent(() => {
    items.value = [...items.value.slice(0, index), ...items.value.slice(index + 1)]
  })
}
</script>
