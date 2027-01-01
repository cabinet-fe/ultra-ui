<template>
  <FormControl>
    <div v-if="!readonly" :class="className">
      <u-input
        ref="inputRef"
        :class="cls.e('field')"
        :model-value="displayed"
        v-bind="$attrs"
        :placeholder
        :prefix
        inputmode="decimal"
        @update:model-value="handleUpdateModelValue"
        @change="handleChange"
        @keydown.stop="handleKeydown"
        @focus="handleFocus"
        @blur="handleBlur"
        :size
        :readonly
        :disabled
        :clearable="false"
      >
        <template #suffix v-if="hasSuffix">
          <span :class="cls.e('suffix')">
            <button
              v-if="props.clearable"
              :class="[cls.e('clear'), bem.is('hidden', !showClear)]"
              type="button"
              aria-label="清除"
              @click.stop="handleClear"
            >
              <Close />
            </button>
            <span v-if="hasCustomSuffix" :class="cls.e('suffix-content')">
              {{ suffix }}
              <slot name="suffix" />
            </span>
          </span>
        </template>

        <template #prefix v-if="slots.prefix">
          <slot name="prefix" />
        </template>
      </u-input>

      <!-- 步进按钮外置在输入框右侧，保证 44×44 触控热区（移动端形态） -->
      <div v-if="showStep" :class="cls.e('step')">
        <button
          type="button"
          aria-label="减少"
          :class="bem.is('disabled', disabled || !reducible)"
          :disabled="disabled || !reducible"
          @click="decrease"
        >
          <Minus />
        </button>
        <button
          type="button"
          aria-label="增加"
          :class="bem.is('disabled', disabled || !increasable)"
          :disabled="disabled || !increasable"
          @click="increase"
        >
          <Plus />
        </button>
      </div>
    </div>

    <template v-else>
      {{ formatText(displayed) }}
    </template>

    <template #preview="{ value }">{{ formatText(getDisplayed(value)) }}</template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { useFormControl } from '@veltra/compositions'
import { Close, Minus, Plus } from '@veltra/icons/normal'
import { useNumberInput } from '@veltra/ui-shared'
import { FORM_EMPTY_CONTENT } from '@veltra/utils'
import { computed, useTemplateRef } from 'vue'

import { bem } from '../../shared/bem'
import type { InputExposed } from '../../types/input'
import type { NumberInputEmits, NumberInputProps } from '../../types/number-input'
import { UInput } from '../input'

defineOptions({ name: 'UNumberInput', inheritAttrs: false })

const props = withDefaults(defineProps<NumberInputProps>(), {
  placeholder: '请输入',
  clearable: true,
  disabled: undefined,
  readonly: undefined
})

const slots = defineSlots<{ prefix?: () => any; suffix?: () => any }>()

const emitEvent = defineEmits<NumberInputEmits>()
const localModel = defineModel<NumberInputProps['modelValue']>()
const { model, FormControl, size, disabled, readonly, emit } = useFormControl(
  props,
  localModel,
  emitEvent
)

const inputRef = useTemplateRef<InputExposed>('inputRef')

const cls = bem('number-input')

const className = computed(() => {
  return [cls.b, cls.m(size.value)]
})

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

function formatText(text: string) {
  return text ? `${props.prefix ?? ''}${text}${props.suffix ?? ''}` : FORM_EMPTY_CONTENT
}

const hasCustomSuffix = computed(() => !!props.suffix || !!slots.suffix)

const hasSuffix = computed(() => props.clearable || hasCustomSuffix.value)

// 移动端无 hover，有输入即展示清除按钮
const showClear = computed(() => {
  return props.clearable && !disabled.value && displayed.value !== ''
})
</script>
