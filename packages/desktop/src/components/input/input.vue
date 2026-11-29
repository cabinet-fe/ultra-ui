<template>
  <div
    v-if="!readonly"
    v-bind="$attrs"
    :class="inputClass"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
  >
    <span v-if="$slots.prefix || prefix" :class="prefixClass" @click="handlePrefixClick">
      {{ prefix }}
      <slot name="prefix"></slot>
    </span>

    <input
      :class="cls.e('native')"
      :placeholder="props.placeholder"
      type="text"
      :value="model"
      @input="handleInput"
      @change="handleChange"
      @focus="handleFocus"
      @blur="handleBlur"
      @compositionstart="handleCompositionStart"
      @compositionend="handleCompositionEnd"
      autocomplete="off"
      ref="el"
      :disabled="disabled"
      :readonly="nativeReadonly"
    />

    <span :class="suffixClass" v-if="hasSuffix">
      <UIcon v-if="showClear" :class="cls.e('clear')" title="清除" @click.stop="clearModelValue">
        <Close />
      </UIcon>

      <span v-else :class="cls.e('suffix-content')" @click="handleSuffixClick">
        {{ suffix }}
        <slot name="suffix"></slot>
      </span>
    </span>
  </div>

  <template v-else>
    {{ generateModel || FORM_EMPTY_CONTENT }}
  </template>
</template>

<script lang="tsx" setup>
import './style'
import { useFocus, useFormFallbackProps } from '@veltra/compositions'
import { Close } from '@veltra/icons/normal'
import { useInput } from '@veltra/ui-shared/input/use-input.ts'
import { bem, FORM_EMPTY_CONTENT, injectFormContext } from '@veltra/utils'
import { ref, shallowRef } from 'vue'

import type { InputEmits, InputProps, _InputExposed } from '../../types'
import { UIcon } from '../icon'

defineOptions({ name: 'UInput', inheritAttrs: false })

const props = withDefaults(defineProps<InputProps>(), {
  placeholder: '请输入',
  clearable: true,
  disabled: undefined,
  readonly: undefined
})

const emit = defineEmits<InputEmits>()

const model = defineModel<string>()

const { formProps } = injectFormContext()

const { size, disabled, readonly } = useFormFallbackProps([formProps ?? {}, props])

const { focus, handleBlur, handleFocus } = useFocus((focused) => {
  if (focused) {
    emit('focus')
  } else {
    emit('blur')
  }
})

const hovered = ref(false)
const handleMouseEnter = () => {
  hovered.value = true
}

const handleMouseLeave = () => {
  hovered.value = false
}

const {
  cls,
  inputClass,
  prefixClass,
  suffixClass,
  showClear,
  hasSuffix,
  generateModel,
  handleCompositionStart,
  handleCompositionEnd,
  handleInput,
  handlePrefixClick,
  handleSuffixClick,
  clearModelValue,
  handleChange
} = useInput({ props, model, emit, bem, size, disabled, readonly, focus, clearEngaged: hovered })

const el = shallowRef<HTMLInputElement>()

defineExpose<_InputExposed>({ el })
</script>
