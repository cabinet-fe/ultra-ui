<template>
  <FormControl>
    <label v-bind="$attrs" :class="classList">
      <input
        type="radio"
        :class="cls.e('native')"
        :value
        v-model="model"
        :disabled="disabled || readonly"
      />

      <span :class="cls.e('label')">
        <slot>{{ label }}</slot>
      </span>

      <!-- 右侧圆形选中标记：列表行式选项的移动端惯例 -->
      <span :class="cls.e('indicator')">
        <span :class="cls.e('dot')" v-if="radioChecked"></span>
      </span>
    </label>
    <template #preview="{ value }">{{ value === props.value ? '已选中' : '未选中' }}</template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl } from '@veltra/compositions'
import { computed } from 'vue'

import { bem } from '../../shared/bem'
import type { RadioEmits, RadioProps } from '../../types/radio'

defineOptions({ name: 'URadio', inheritAttrs: false })

const props = withDefaults(defineProps<RadioProps>(), { disabled: undefined, readonly: undefined })

defineEmits<RadioEmits>()

const cls = bem('radio')

const localModel = defineModel<any>()
const { model, FormControl, size, disabled, readonly } = useFormControl(props, localModel)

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
