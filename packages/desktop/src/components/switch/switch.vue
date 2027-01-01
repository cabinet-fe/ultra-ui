<template>
  <FormControl>
    <label v-bind="$attrs" :class="switchClass" @click.stop>
      <input
        type="checkbox"
        :class="cls.e('native')"
        :checked="model"
        :disabled="disabled"
        @input="handleInput"
      />
      <span :class="[cls.e('text'), bem.is('selected', !model)]" v-if="inactiveText">
        {{ inactiveText }}
      </span>

      <div :class="cls.e('button')">
        <span :class="cls.e('thumb')"></span>
      </div>

      <span v-if="activeText" :class="[cls.e('text'), bem.is('selected', model)]">
        {{ activeText }}
      </span>
    </label>
    <template #preview="{ value }">{{
      value ? activeText || '开' : inactiveText || '关'
    }}</template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl } from '@veltra/compositions'
import { bem } from '@veltra/utils'
import { computed } from 'vue'

import type { SwitchEmits, SwitchProps, _SwitchExposed } from '../../types'

defineOptions({ name: 'USwitch', inheritAttrs: false })

const props = withDefaults(defineProps<SwitchProps>(), { disabled: undefined, readonly: undefined })

const emitEvent = defineEmits<SwitchEmits>()
const localModel = defineModel<boolean>()
const { model, FormControl, size, disabled, readonly, emit } = useFormControl(
  props,
  localModel,
  emitEvent
)

const cls = bem('switch')

const switchClass = computed(() => {
  return [
    cls.b,
    cls.m(size.value),
    bem.is('disabled', disabled.value),
    bem.is('readonly', readonly.value),
    bem.is('checked', model.value)
  ]
})

const handleInput = (e: Event) => {
  const target = e.target as HTMLInputElement
  if (disabled.value || readonly.value) {
    // 原生 checkbox 没有 readonly：被拦截的点击已把它拨动，而 model 未变、`:checked` 不会重刷；
    // 不拨回的话解除只读后的第一次点击只是「拨回」，看起来点不动
    target.checked = !!model.value
    return
  }

  model.value = target.checked
  emit('change', target.checked)
}
</script>
