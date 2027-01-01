<template>
  <u-grid-item :span="props.span" :class="className">
    <label
      v-if="props.label || $slots.label"
      :class="[cls.e('label'), bem.is('required', !!props.rules?.required)]"
      :style="labelStyles"
    >
      <u-tip
        v-if="props.tips"
        :content="props.tips"
        :size="size"
        :class="cls.e('tips')"
        :show-delay="500"
      >
        <span :class="cls.e('tip-label')">
          <slot name="label">{{ props.label }}{{ labelPosition === 'top' ? '' : ':' }}</slot>
        </span>
      </u-tip>
      <template v-else>
        <slot name="label">{{ props.label }}{{ labelPosition === 'top' ? '' : ':' }}</slot>
      </template>
    </label>

    <section :class="cls.e('wrapper')">
      <div :class="cls.e('content')">
        <slot />
        <div v-if="$slots.preview" :class="formCls.e('data-before')">
          <span :class="formCls.e('changed-tag')">{{
            formProps?.modifiedLabel ?? '变更前：'
          }}</span>
          <slot name="preview" />
        </div>
      </div>

      <section :class="cls.e('error')" v-if="!readonly && !formProps?.noTips">
        <transition name="form-item-tips" mode="out-in">
          <span :data-field="props.field" :class="cls.e('error-text')" v-if="!!errorTip">
            {{ errorTip }}
          </span>
        </transition>
      </section>
    </section>
  </u-grid-item>
</template>

<script lang="ts" setup>
import './style'
import { useConfig, useFormItem } from '@veltra/compositions'
import { bem, withUnit } from '@veltra/utils'
import { type CSSProperties, computed, inject } from 'vue'

import type { FormItemProps } from '../../types'
import { UGridItem } from '../grid'
import { GridDIKey } from '../grid/di'
import { UTip } from '../tip'

const { item: props, onControlChange } = defineProps<{
  item: FormItemProps
  onControlChange?: (...args: any[]) => void
}>()

defineSlots<{ label?: () => any; default?: () => any; preview?: () => any }>()

const cls = bem('form-item')
const formCls = bem('form')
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

const { formProps, size, readonly, labelPosition, errorTip } = useFormItem({
  props,
  hidden: isHiddenBySpan,
  onControlChange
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
