<template>
  <FormControl>
    <label v-bind="$attrs" :class="className">
      <input
        type="checkbox"
        :class="cls.e('native')"
        :checked="checked"
        :disabled="disabled"
        @click="handleInput"
      />

      <span :class="cls.e('wrap')">
        <svg
          :class="[cls.e('check'), bem.is('on', !!checked)]"
          viewBox="0 0 64 64"
          fill="currentColor"
        >
          <path
            d="M50.42,16.76L22.34,39.45l-8.1-11.46c-1.12-1.58-3.3-1.96-4.88-0.84c-1.58,1.12-1.95,3.3-0.84,4.88l10.26,14.51  c0.56,0.79,1.42,1.31,2.38,1.45c0.16,0.02,0.32,0.03,0.48,0.03c0.8,0,1.57-0.27,2.2-0.78l30.99-25.03c1.5-1.21,1.74-3.42,0.52-4.92  C54.13,15.78,51.93,15.55,50.42,16.76z"
          ></path>
        </svg>
        <span :class="[cls.m('indeterminate'), bem.is('on', !checked && !!indeterminate)]"></span>
      </span>

      <span :class="cls.e('label')" v-if="$slots.default"><slot /> </span>
    </label>
    <template #preview="{ value }">{{ value ? '是' : '否' }}</template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl } from '@veltra/compositions'
import { bem } from '@veltra/utils'
import { computed } from 'vue'

import type { CheckboxProps, CheckboxEmits } from '../../types'

defineOptions({ name: 'UCheckbox', inheritAttrs: false })
const props = withDefaults(defineProps<CheckboxProps>(), {
  disabled: undefined,
  readonly: undefined
})

const emitEvent = defineEmits<CheckboxEmits>()
const localModel = defineModel<boolean>()
const {
  model: checked,
  FormControl,
  size,
  disabled,
  readonly,
  emit
} = useFormControl(props, localModel, emitEvent)
const cls = bem('checkbox')

const className = computed(() => {
  return [
    cls.b,
    cls.m(size.value),
    bem.is('disabled', disabled.value),
    bem.is('readonly', readonly.value),
    bem.is('checked', checked.value || props.indeterminate)
  ]
})

const handleInput = (e: MouseEvent) => {
  const target = e.target as HTMLInputElement
  if (readonly.value) {
    // 原生 checkbox 没有 readonly：被拦截的点击已把它拨动，而选中值未变、`:checked` 不会重刷；
    // 不拨回的话解除只读后的第一次点击只是「拨回」，看起来点不动
    target.checked = !target.checked
    return
  }
  checked.value = target.checked
  emit('change', target.checked, e)
}
</script>
