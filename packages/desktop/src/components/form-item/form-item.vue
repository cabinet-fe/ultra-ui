<template>
  <u-grid-item :span="span" :class="className">
    <label
      v-if="props.label || $slots.label"
      :class="[cls.e('label'), bem.is('required', !!rules?.required)]"
      :style="labelStyles"
    >
      <u-tip v-if="tips" :content="tips" :size="size" :class="cls.e('tips')" :show-delay="500">
        <span :class="cls.e('tip-label')">
          <slot name="label">{{ label }}{{ labelPosition === 'top' ? '' : ':' }}</slot>
        </span>
      </u-tip>
      <template v-else>
        <slot name="label">{{ label }}{{ labelPosition === 'top' ? '' : ':' }}</slot>
      </template>
    </label>

    <section :class="cls.e('wrapper')">
      <div :class="cls.e('content')">
        <ContentSlot>
          <slot></slot>
        </ContentSlot>
      </div>

      <section :class="cls.e('error')" v-if="!readonly && !formProps?.noTips">
        <transition name="form-item-tips" mode="out-in">
          <span :class="cls.e('error-text')" v-if="!!errorTip">
            {{ errorTip }}
          </span>
        </transition>
      </section>
    </section>
  </u-grid-item>
</template>

<script lang="tsx" setup>
import './style'
import { useConfig, useFormItem } from '@veltra/compositions'
import { bem, withUnit } from '@veltra/utils'
import { type CSSProperties, computed, inject } from 'vue'

import type { FormItemEmits, FormItemProps } from '../../types'
import { UGridItem } from '../grid'
import { GridDIKey } from '../grid/di'
import { UTip } from '../tip'

defineOptions({ name: 'UFormItem' })

const props = withDefaults(defineProps<FormItemProps>(), {
  readonly: undefined,
  disabled: undefined
})

const emit = defineEmits<FormItemEmits>()

defineSlots<{ label?: () => any; default?: () => any }>()

const cls = bem('form-item')
const { config } = useConfig()
const gridCtx = inject(GridDIKey, undefined)

const isHiddenBySpan = computed(() => {
  const { span } = props
  if (span === 0) return true
  if (span && typeof span === 'object') {
    const bp = gridCtx?.currentBreakpoint.value
    return (bp ? (span[bp.name] ?? span.default) : span.default) === 0
  }
  return false
})

const { formProps, size, readonly, labelPosition, errorTip, ContentSlot } = useFormItem({
  props,
  hidden: isHiddenBySpan,
  onControlChange: (...args) => emit('change', ...args)
})

const className = computed(() =>
  [
    cls.b,
    cls.m(size.value),
    bem.is('error', !!errorTip.value),
    bem.is('label-top', labelPosition.value === 'top'),
    bem.is('readonly', readonly.value)
  ].join(' ')
)

const labelStyles = computed<CSSProperties>(() => {
  if (labelPosition.value === 'top') return {}
  return {
    width: withUnit(props.labelWidth ?? formProps?.labelWidth ?? config.form.labelWidth, 'px')
  }
})
</script>
