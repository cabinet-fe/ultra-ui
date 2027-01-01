<template>
  <form ref="formRef" :class="[cls.b, bem.is('readonly', readonly)]" @submit.prevent>
    <div v-if="props.title || $slots.header" :class="cls.e('title')">
      <slot name="header">{{ props.title }}</slot>
    </div>

    <slot />
  </form>
</template>

<script lang="ts" setup>
import './style'
import { useFormFields } from '@veltra/compositions'
import { provideFormContext } from '@veltra/utils'
import { nextTick, toRef, useTemplateRef } from 'vue'

import { bem } from '../../shared/bem'
import type { FormEmits, FormProps, _FormExposed } from '../../types/form'
import FormItemLayout from '../form-item/form-item-layout.vue'

defineOptions({ name: 'UForm' })

const props = defineProps<FormProps>()

const emit = defineEmits<FormEmits>()

defineSlots<{
  /** 分组标题插槽，优先于 title prop */
  header?: () => any
  default?: () => any
}>()

const cls = bem('form')
const formItemCls = bem('form-item')
const formRef = useTemplateRef<HTMLFormElement>('formRef')

const {
  validate: runValidate,
  clearValidate,
  reset,
  registerField,
  unregisterField,
  shouldValidate,
  getBaselineModel,
  handleFieldUpdate
} = useFormFields({ props, onFieldUpdate: (field, value) => emit('field:update', field, value) })

/** 校验失败后滚动到第一条错误提示，保证小屏上错误可见 */
async function validate(keys?: string[]) {
  const valid = await runValidate(keys)
  if (!valid) {
    await nextTick()

    const errors = formRef.value?.querySelectorAll<HTMLElement>(`.${formItemCls.e('error-text')}`)
    const first = errors && [...errors].find((el) => !keys || keys.includes(el.dataset.field!))
    first?.scrollIntoView({ block: 'center' })
  }
  return valid
}

provideFormContext({
  formProps: props,
  FormItemLayout,
  registerField,
  unregisterField,
  validateFields: validate,
  shouldValidate,
  handleFieldUpdate,
  getBaselineModel
})

defineExpose<_FormExposed>({ el: toRef(() => formRef.value), validate, clearValidate, reset })
</script>
