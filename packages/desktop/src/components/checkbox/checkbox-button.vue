<template>
  <FormControl>
    <div
      v-if="!readonly"
      v-bind="$attrs"
      :class="className"
      role="checkbox"
      :aria-checked="!!checked"
      :aria-disabled="disabled"
      :tabindex="disabled ? -1 : 0"
      @click="handleInput"
      @keydown.enter.prevent="handleInput"
      @keydown.space.prevent="handleInput"
    >
      <slot />
    </div>

    <u-tag v-else-if="checked !== undefined" :type="checked ? 'success' : 'danger'">
      {{ checked ? '是' : '否' }}
    </u-tag>

    <template v-else>
      {{ FORM_EMPTY_CONTENT }}
    </template>
    <template #preview="{ value }">{{ value ? '是' : '否' }}</template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl } from '@veltra/compositions'
import { bem, FORM_EMPTY_CONTENT } from '@veltra/utils'
import { computed } from 'vue'

import type { CheckboxButtonProps, CheckboxButtonEmits } from '../../types'
import { UTag } from '../tag'

defineOptions({ name: 'UCheckboxButton', inheritAttrs: false })

const props = withDefaults(defineProps<CheckboxButtonProps>(), {
  disabled: undefined,
  readonly: undefined,
  type: 'primary',
  round: false
})

const emitEvent = defineEmits<CheckboxButtonEmits>()
const localModel = defineModel<boolean>()
const {
  model: checked,
  FormControl,
  size,
  disabled,
  readonly,
  emit
} = useFormControl(props, localModel, emitEvent)

defineSlots<{ default(): any }>()

const cls = bem('checkbox-button')

const className = computed(() => {
  return [
    cls.b,
    cls.m(size.value),
    bem.is(props.type),
    bem.is('round', props.round),
    bem.is('disabled', disabled.value),
    bem.is('checked', checked.value)
  ]
})

const handleInput = () => {
  if (disabled.value) return
  const next = !checked.value
  checked.value = next
  emit('change', next)
}
</script>
