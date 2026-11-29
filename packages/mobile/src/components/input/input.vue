<template>
  <div v-if="!readonly" v-bind="rootAttrs" :class="inputClass" @click="el?.focus()">
    <span v-if="$slots.prefix || prefix" :class="prefixClass" @click="handlePrefixClick">
      {{ prefix }}
      <slot name="prefix"></slot>
    </span>

    <input
      :class="cls.e('native')"
      :placeholder="props.placeholder"
      type="text"
      :value="model"
      v-bind="nativeAttrs"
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
      <button
        v-if="showClear"
        :class="cls.e('clear')"
        type="button"
        aria-label="清除"
        @click.stop="clearModelValue"
        key="clear"
      >
        <Close />
      </button>

      <span v-else :class="cls.e('suffix-content')" @click="handleSuffixClick" key="suffix">
        {{ suffix }}
        <slot name="suffix"></slot>
      </span>
    </span>
  </div>

  <template v-else>
    {{ generateModel || FORM_EMPTY_CONTENT }}
  </template>
</template>

<script lang="ts" setup>
import './style'
import { o } from '@cat-kit/core'
import { useFocus, useFormFallbackProps } from '@veltra/compositions'
import { Close } from '@veltra/icons/normal'
import { useInput } from '@veltra/ui-shared/input/use-input.ts'
import { FORM_EMPTY_CONTENT, injectFormContext } from '@veltra/utils'
import { computed, shallowRef, useAttrs } from 'vue'

import { bem } from '../../shared/bem'
import type { InputEmits, InputProps, _InputExposed } from '../../types/input'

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

/**
 * 透传到原生 input 的原生属性（输入约束与移动端键盘提示，如 inputmode 弹出数字键盘、
 * maxlength 限制长度），其余属性仍落在根元素上，不构成新的公开 prop
 */
const NATIVE_INPUT_ATTRS = ['inputmode', 'enterkeyhint', 'maxlength'] as const

const attrs = useAttrs()

const nativeAttrs = computed(() => o(attrs as Record<string, any>).pick([...NATIVE_INPUT_ATTRS]))

const rootAttrs = computed(() => o(attrs as Record<string, any>).omit([...NATIVE_INPUT_ATTRS]))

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
} = useInput({ props, model, emit, bem, size, disabled, readonly, focus, clearEngaged: true })

const el = shallowRef<HTMLInputElement>()

defineExpose<_InputExposed>({ el })
</script>
