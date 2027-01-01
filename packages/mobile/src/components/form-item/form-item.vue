<template>
  <FormItemLayout :item="props" :on-control-change="onControlChange">
    <template v-if="$slots.label" #label><slot name="label" /></template>
    <slot />
  </FormItemLayout>
</template>

<script lang="ts" setup>
import './style'
import type { FormItemEmits, FormItemProps } from '../../types/form-item'
import FormItemLayout from './form-item-layout.vue'

defineOptions({ name: 'UFormItem' })

const props = withDefaults(defineProps<FormItemProps>(), {
  readonly: undefined,
  disabled: undefined
})

const emit = defineEmits<FormItemEmits>()
defineSlots<{ label?: () => any; default?: () => any }>()

function onControlChange(...args: any[]) {
  emit('change', ...args)
}
</script>
