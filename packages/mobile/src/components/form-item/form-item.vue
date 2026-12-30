<template>
  <div :class="className">
    <label
      v-if="props.label || $slots.label"
      :class="[cls.e('label'), bem.is('required', !!rules?.required)]"
      :style="labelStyles"
    >
      <slot name="label">{{ label }}</slot>
    </label>

    <section :class="cls.e('wrapper')">
      <div ref="contentRef" :class="cls.e('content')">
        <ContentSlot>
          <slot></slot>
        </ContentSlot>
      </div>

      <!-- 只有表单控件处于非只读状态时，才显示错误提示（行内下方，不弹桌面 tooltip） -->
      <transition name="form-item-tips">
        <span :class="cls.e('error-text')" v-if="!readonly && !formProps?.noTips && !!errorTip">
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
  onBeforeUnmount,
  onMounted,
  onUpdated,
  shallowRef,
  useTemplateRef
} from 'vue'

import { bem } from '../../shared/bem'
import type { FormItemEmits, FormItemProps } from '../../types/form-item'

defineOptions({ name: 'UFormItem' })

const props = withDefaults(defineProps<FormItemProps>(), {
  readonly: undefined,
  disabled: undefined
})

const emit = defineEmits<FormItemEmits>()

defineSlots<{ label?: () => any; default?: () => any }>()

const cls = bem('form-item')

const { formProps, size, disabled, readonly, labelPosition, errorTip, ContentSlot } = useFormItem({
  props,
  onControlChange: (...args) => emit('change', ...args)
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
onBeforeUnmount(() => observer?.disconnect())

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
