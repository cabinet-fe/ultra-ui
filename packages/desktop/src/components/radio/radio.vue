<template>
  <FormControl>
    <label v-bind="$attrs" :class="classList">
      <input
        type="radio"
        :class="cls.e('native')"
        :value="value"
        v-model="model"
        :disabled="disabled || readonly"
      />

      <section :class="cls.e('button')">
        <span :class="cls.e('inner')"></span>
      </section>

      <span :class="cls.e('label')">
        <slot>{{ label }}</slot>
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

import type { RadioProps, RadioEmits } from '../../types'

defineOptions({ name: 'URadio', inheritAttrs: false })

const props = withDefaults(defineProps<RadioProps>(), { disabled: undefined, readonly: undefined })

defineEmits<RadioEmits>()
const localModel = defineModel<any>()
const { model, FormControl, size, disabled, readonly } = useFormControl(props, localModel)

const cls = bem('radio')

const radioChecked = computed(() => model.value === props.value)

const classList = computed(() => {
  return [
    cls.b,
    cls.m(size.value),
    bem.is('disabled', disabled.value || readonly.value),
    bem.is('checked', radioChecked.value)
  ]
})
</script>
