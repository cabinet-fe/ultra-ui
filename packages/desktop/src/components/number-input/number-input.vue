<template>
  <u-input
    v-if="!readonly"
    ref="inputRef"
    :class="className"
    :model-value="displayed"
    v-bind="inputProps"
    @update:model-value="handleUpdateModelValue"
    @change="handleChange"
    @keydown.stop="handleKeydown"
    @focus="handleFocus"
    @blur="handleBlur"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
    :size="size"
    :readonly="readonly"
    :disabled="disabled"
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
    {{ generateDisplayed || FORM_EMPTY_CONTENT }}
  </template>
</template>

<script lang="ts" setup>
import './style'
import { o } from '@cat-kit/core'
import { useFormFallbackProps } from '@veltra/compositions'
import { vRipple } from '@veltra/directives'
import { ArrowDown, ArrowUp, Close } from '@veltra/icons/normal'
import {
  applyNumberPrecision,
  canDecrease,
  canIncrease,
  clampNumberValue,
  formatNumberDisplay,
  parseNumberDisplay,
  resolveDefaultMaxPrecision,
  resolveStep,
  stepNumber,
  toStoredValue
} from '@veltra/ui-shared/number-input/format'
import { bem, FORM_EMPTY_CONTENT, injectFormContext, Tween } from '@veltra/utils'
import { computed, shallowRef, useAttrs, watch } from 'vue'

import type { InputExposed, NumberInputEmits, NumberInputProps } from '../../types'
import { UIcon } from '../icon'
import { UInput } from '../input'

defineOptions({ name: 'UNumberInput', inheritAttrs: false })

const props = withDefaults(defineProps<NumberInputProps>(), {
  placeholder: '请输入',
  clearable: true,
  disabled: undefined,
  readonly: undefined
})
const emit = defineEmits<NumberInputEmits>()

const slots = defineSlots<{ prefix?: () => any; suffix?: () => any }>()

const { formProps } = injectFormContext()

const { size, disabled, readonly } = useFormFallbackProps([formProps ?? {}, props], {
  size: 'default',
  disabled: false,
  readonly: false
})

const attrs = useAttrs()

const inputProps = computed(() => ({
  ...attrs,
  ...o(props).pick(['disabled', 'placeholder', 'size', 'prefix'])
}))

const inputRef = shallowRef<InputExposed>()

const inputDom = computed(() => inputRef.value?.el)

const cls = bem('number-input')

const className = computed(() => {
  return [cls.b, cls.m(size.value)]
})

const model = defineModel<NumberInputProps['modelValue']>()

const displayed = shallowRef('')

const focused = shallowRef(false)
const hovered = shallowRef(false)

const generateDisplayed = computed(() => {
  if (!displayed.value) return ''

  return `${props.prefix ?? ''}${displayed.value}${props.suffix ?? ''}`
})

const showStep = computed(() => props.step !== undefined && props.step !== false)

const hasCustomSuffix = computed(() => !!props.suffix || !!slots.suffix)

const hasSuffix = computed(() => props.clearable || hasCustomSuffix.value || showStep.value)

const showClear = computed(() => {
  return props.clearable && !disabled.value && displayed.value !== '' && hovered.value
})

const stepVal = computed(() => resolveStep(props.step))

const increasable = computed(() =>
  canIncrease(model.value, { max: props.max, multiple: props.multiple })
)

const reducible = computed(() =>
  canDecrease(model.value, { min: props.min, multiple: props.multiple })
)

const defaultMaxPrecision = computed(() =>
  resolveDefaultMaxPrecision(model.value, stepVal.value, props.multiple)
)

function getDisplayed(num?: number): string {
  return formatNumberDisplay(num, props, defaultMaxPrecision.value)
}

watch(
  [model, focused, () => props.currency],
  ([modelValue, inputFocused]) => {
    if (inputFocused) return
    displayed.value = getDisplayed(modelValue)
  },
  { immediate: true }
)

function handleUpdateModelValue(input: string): void {
  const newVal = parseNumberDisplay(input, model.value, props)
  model.value = clampNumberValue(newVal, props)
  displayed.value = input
}

function handleClear(): void {
  if (!showClear.value) return
  model.value = undefined
  displayed.value = ''
  emit('clear')
}

function handleChange() {
  emit('change', model.value)
}

const tween = new Tween(
  { n: model.value ?? 0 },
  {
    onUpdate(state) {
      const _rawInput = inputDom.value
      if (!_rawInput) return
      // 如果存在倍数，tween.state.n 存储的是原始值，需要乘以倍数后传给 getDisplayed
      _rawInput.value = getDisplayed(toStoredValue(state.n, props.multiple))
    },
    // 动画进行的过程值有可能被改变, 因此在onComplete中确保还原的是原本的值
    onComplete() {
      const _rawInput = inputDom.value
      if (!_rawInput) return
      _rawInput.value = getDisplayed(model.value)
    }
  }
)

/**
 * 步进后更新输入框的展示值
 * 步长为 1 时直接展示目标值, 不播放数字滚动动画
 * @param rawFrom 步进前的原始值（存在倍数时为除以倍数后的值）
 * @param rawTarget 步进后的原始值（存在倍数时为除以倍数后的值）
 */
function updateStepDisplay(rawFrom: number, rawTarget: number): void {
  tween.state.n = rawFrom

  if (stepVal.value === 1) {
    tween.state.n = rawTarget
    const _rawInput = inputDom.value
    if (!_rawInput) return
    _rawInput.value = getDisplayed(toStoredValue(rawTarget, props.multiple))
    return
  }

  tween.to({ n: rawTarget })
}

function commitStep(direction: 'increase' | 'decrease'): void {
  if (disabled.value) return
  const next = stepNumber(model.value, direction, props)
  model.value = next.value
  updateStepDisplay(next.rawFrom, next.rawTarget)
}

function increase(): void {
  commitStep('increase')
}

function decrease(): void {
  commitStep('decrease')
}

function handleKeydown(e: KeyboardEvent): void {
  if (!props.step) return
  if (e.key === 'ArrowUp') {
    e.preventDefault()
    return increase()
  }
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    return decrease()
  }
}

function handleFocus(): void {
  focused.value = true

  // 如果初始值和当前设置的精度不匹配则进行精度修正
  if (model.value === undefined) return
  model.value = applyNumberPrecision(model.value, props)
}

function handleBlur(): void {
  focused.value = false
  model.value = props.modelValue
}

function handleMouseEnter(): void {
  hovered.value = true
}

function handleMouseLeave(): void {
  hovered.value = false
}
</script>
