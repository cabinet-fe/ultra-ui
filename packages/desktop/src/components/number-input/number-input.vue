<template>
  <FormControl>
    <u-input
      v-if="!readonly"
      ref="inputRef"
      :class="className"
      :model-value="displayed"
      v-bind="$attrs"
      :placeholder
      :prefix
      @update:model-value="handleUpdateModelValue"
      @change="handleChange"
      @keydown.stop="handleKeydown"
      @focus="handleFocus"
      @blur="handleBlur"
      @mouseenter="handleMouseEnter"
      @mouseleave="handleMouseLeave"
      :size
      :readonly
      :disabled
      :clearable="false"
    >
      <template #suffix v-if="hasSuffix">
        <span :class="cls.e('suffix')">
          <u-icon
            v-if="props.clearable"
            :class="[cls.e('clear'), bem.is('hidden', !showClear)]"
            :title="showClear ? '清除' : undefined"
            @click.stop="handleClear"
          >
            <Close />
          </u-icon>
          <span v-if="hasCustomSuffix" :class="cls.e('suffix-content')">
            {{ suffix }}
            <slot name="suffix" />
          </span>
        </span>

        <div v-if="showStep" :class="cls.e('step')">
          <u-icon
            @click="increase"
            v-ripple="!disabled && increasable"
            :class="bem.is('disabled', disabled || !increasable)"
          >
            <ArrowUp />
          </u-icon>
          <u-icon
            @click="decrease"
            v-ripple="!disabled && reducible"
            :class="bem.is('disabled', disabled || !reducible)"
          >
            <ArrowDown />
          </u-icon>
        </div>
      </template>

      <template #prefix v-if="slots.prefix">
        <slot name="prefix" />
      </template>
    </u-input>

    <template v-else>
      {{ formatValue(model) }}
    </template>
    <template #preview="{ value }">{{ formatValue(value) }}</template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl } from '@veltra/compositions'
import { vRipple } from '@veltra/directives'
import { ArrowDown, ArrowUp, Close } from '@veltra/icons/normal'
import { useNumberInput } from '@veltra/ui-shared'
import { bem, FORM_EMPTY_CONTENT } from '@veltra/utils'
import { computed, shallowRef, useTemplateRef } from 'vue'

import type { NumberInputEmits, NumberInputProps, InputExposed } from '../../types'
import { UIcon } from '../icon'
import { UInput } from '../input'

defineOptions({ name: 'UNumberInput', inheritAttrs: false })

const props = withDefaults(defineProps<NumberInputProps>(), {
  placeholder: '请输入',
  clearable: true,
  disabled: undefined,
  readonly: undefined
})
const emitEvent = defineEmits<NumberInputEmits>()
const localModel = defineModel<NumberInputProps['modelValue']>()
const { model, FormControl, size, disabled, readonly, emit } = useFormControl(
  props,
  localModel,
  emitEvent
)

const slots = defineSlots<{ prefix?: () => any; suffix?: () => any }>()

const inputRef = useTemplateRef<InputExposed>('inputRef')

const cls = bem('number-input')

const className = computed(() => {
  return [cls.b, cls.m(size.value)]
})

const hovered = shallowRef(false)

const {
  displayed,
  getDisplayed,
  showStep,
  increasable,
  reducible,
  handleUpdateModelValue,
  handleClear,
  handleChange,
  increase,
  decrease,
  handleKeydown,
  handleFocus,
  handleBlur
} = useNumberInput({
  props,
  model,
  getInputEl: () => inputRef.value?.el,
  isDisabled: () => disabled.value,
  showClear: () => showClear.value,
  onClear: () => emit('clear'),
  onChange: (value) => emit('change', value)
})

function formatValue(value?: number) {
  const text = getDisplayed(value)
  return text ? `${props.prefix ?? ''}${text}${props.suffix ?? ''}` : FORM_EMPTY_CONTENT
}

const hasCustomSuffix = computed(() => !!props.suffix || !!slots.suffix)

const hasSuffix = computed(() => props.clearable || hasCustomSuffix.value || showStep.value)

const showClear = computed(() => {
  return props.clearable && !disabled.value && displayed.value !== '' && hovered.value
})

function handleMouseEnter(): void {
  hovered.value = true
}

function handleMouseLeave(): void {
  hovered.value = false
}
</script>
