<template>
  <div :class="className">
    <label
      v-if="props.label || $slots.label"
      :class="[cls.e('label'), bem.is('required', !!props.rules?.required)]"
      :style="labelStyles"
    >
      <slot name="label">{{ props.label }}</slot>
    </label>

    <section :class="cls.e('wrapper')">
      <div ref="contentRef" :class="cls.e('content')">
        <slot />
        <div v-if="$slots.preview" :class="formCls.e('data-before')">
          <span :class="formCls.e('changed-tag')">{{
            formProps?.modifiedLabel ?? '变更前：'
          }}</span>
          <slot name="preview" />
        </div>
      </div>

      <!-- 只有表单控件处于非只读状态时，才显示错误提示（行内下方，不弹桌面 tooltip） -->
      <transition name="form-item-tips">
        <span
          :data-field="props.field"
          :class="cls.e('error-text')"
          v-if="!readonly && !formProps?.noTips && !!errorTip"
        >
          {{ errorTip }}
        </span>
      </transition>
    </section>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { useFormItem } from '@veltra/compositions'
import { withUnit } from '@veltra/utils'
import {
  type CSSProperties,
  computed,
  onScopeDispose,
  onMounted,
  onUpdated,
  shallowRef,
  useTemplateRef
} from 'vue'

import { bem } from '../../shared/bem'
import type { FormItemProps } from '../../types/form-item'

const { item: props, onControlChange } = defineProps<{
  item: FormItemProps
  onControlChange?: (...args: any[]) => void
}>()

defineSlots<{ label?: () => any; default?: () => any; preview?: () => any }>()

const cls = bem('form-item')
const formCls = bem('form')

const { formProps, size, disabled, readonly, labelPosition, errorTip } = useFormItem({
  props,
  onControlChange
})

const contentRef = useTemplateRef<HTMLElement>('contentRef')
const hasTextarea = shallowRef(false)
const hasDisabledControl = shallowRef(false)

const DISABLED_CONTROL_SELECTOR =
  ':is(.um-input,.um-number-input,.um-password-input,.um-select,.um-multi-select,.um-tree-select,.um-cascade,.um-date-picker,.um-time-picker,.um-textarea,.um-uploader).is-disabled'

function syncControlStates() {
  const el = contentRef.value
  if (!el) return
  hasTextarea.value = Boolean(el.querySelector('.um-textarea'))
  hasDisabledControl.value = Boolean(el.querySelector(DISABLED_CONTROL_SELECTOR))
}

let observer: MutationObserver | undefined

onMounted(() => {
  syncControlStates()
  if (contentRef.value && typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver(syncControlStates)
    observer.observe(contentRef.value, {
      attributes: true,
      attributeFilter: ['class'],
      childList: true,
      subtree: true
    })
  }
})

onUpdated(syncControlStates)
onScopeDispose(() => observer?.disconnect())

const className = computed(() =>
  [
    cls.b,
    cls.m(size.value),
    bem.is('error', !!errorTip.value),
    bem.is('label-top', labelPosition.value === 'top'),
    bem.is('readonly', readonly.value),
    bem.is('has-textarea', hasTextarea.value),
    bem.is('disabled', Boolean(disabled.value || hasDisabledControl.value))
  ].join(' ')
)

/** label 宽度：传了 labelWidth（自身或 UForm）用固定宽，否则按内容自适应 */
const labelStyles = computed<CSSProperties>(() => {
  if (labelPosition.value !== 'left') return {}
  const width = props.labelWidth ?? formProps?.labelWidth
  return width === undefined ? {} : { width: withUnit(width, 'px') }
})
</script>
