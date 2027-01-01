<template>
  <FormControl>
    <label v-bind="$attrs" :class="classList">
      <input
        type="radio"
        :class="cls.e('native')"
        :name="name"
        :value="value"
        v-model="model"
        :disabled="disabled || readonly"
      />

      <span :class="cls.e('face')">
        <span :class="cls.e('label')">
          <slot>{{ label }}</slot>
        </span>
      </span>
    </label>
    <template #preview="{ value }">{{ value === props.value ? '已选中' : '未选中' }}</template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl } from '@veltra/compositions'
import { bem } from '@veltra/utils'
import { computed } from 'vue'

import type { ChipEmits, ChipProps } from '../../types'

defineOptions({ name: 'UChip', inheritAttrs: false })

const props = withDefaults(defineProps<ChipProps>(), { disabled: undefined, readonly: undefined })

defineEmits<ChipEmits>()
const localModel = defineModel<any>()
const { model, FormControl, size, disabled, readonly } = useFormControl(props, localModel)

const cls = bem('chip')

const checked = computed(() => model.value === props.value)

const classList = computed(() => {
  return [
    cls.b,
    cls.m(size.value),
    bem.is('disabled', disabled.value || readonly.value),
    bem.is('checked', checked.value)
  ]
})
</script>
