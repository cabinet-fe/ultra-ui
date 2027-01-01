<template>
  <FormControl>
    <div
      v-if="!readonly"
      v-bind="$attrs"
      :class="[cls.b, bem.is('block', block), bem.is('disabled', disabled), cls.m(size)]"
      role="radiogroup"
    >
      <div
        v-for="item of items"
        :key="item[valueKey]"
        :class="[
          cls.e('item'),
          bem.is('active', item[valueKey] === model),
          bem.is('disabled', disabled || Boolean(disabledItem?.(item)))
        ]"
        role="radio"
        :aria-checked="item[valueKey] === model"
        :aria-disabled="disabled || Boolean(disabledItem?.(item))"
        tabindex="0"
        @click="handleSelect(item)"
        @keydown.enter.prevent="handleSelect(item)"
        @keydown.space.prevent="handleSelect(item)"
      >
        <slot name="item" :item :active="item[valueKey] === model">
          <span :class="cls.e('item-label')">{{ item[labelKey] }}</span>
        </slot>
      </div>
    </div>

    <template v-else>
      {{ labels.get(model) ?? FORM_EMPTY_CONTENT }}
    </template>

    <template #preview="{ value }">{{ labels.get(value) ?? value }}</template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl } from '@veltra/compositions'
import { useChoiceLabels } from '@veltra/ui-shared'
import { FORM_EMPTY_CONTENT } from '@veltra/utils'

import { bem } from '../../shared/bem'
import type { SegmentEmits, SegmentItem, SegmentProps } from '../../types/segment'

defineOptions({ name: 'USegment', inheritAttrs: false })

const props = withDefaults(defineProps<SegmentProps>(), {
  items: () => [],
  disabled: undefined,
  readonly: undefined,
  block: false
})

const emitEvent = defineEmits<SegmentEmits>()
const localModel = defineModel<any>()
const { model, FormControl, size, disabled, readonly, emit } = useFormControl(
  props,
  localModel,
  emitEvent
)

const cls = bem('segment')

const { labelKey, valueKey, labels } = useChoiceLabels(props)

const handleSelect = (item: SegmentItem) => {
  if (disabled.value || props.disabledItem?.(item)) return
  const val = item[valueKey.value]
  if (model.value === val) return
  model.value = val
  emit('change', item)
}
</script>
