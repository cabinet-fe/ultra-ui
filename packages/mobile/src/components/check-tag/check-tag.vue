<template>
  <div :class="classList" @click="handleChange">
    <slot />
  </div>
</template>

<script lang="ts" setup>
import './style'
import { checkTagChecked } from '@veltra/ui-shared/check-tag/checked.ts'
import { computed } from 'vue'

import { bem } from '../../shared/bem'
import type { CheckTagEmits, CheckTagProps } from '../../types/check-tag'

defineOptions({ name: 'UCheckTag' })

const cls = bem('check-tag')

const props = defineProps<CheckTagProps>()

const emits = defineEmits<CheckTagEmits>()

const classList = computed(() => {
  return [
    cls.b,
    bem.is('checked', checkTagChecked(props.modelValue, props.checked)),
    bem.is('disabled', props.disabled)
  ]
})

const handleChange = () => {
  if (props.disabled) return
  const next = !checkTagChecked(props.modelValue, props.checked)
  emits('update:modelValue', next)
  emits('change', next)
}
</script>
