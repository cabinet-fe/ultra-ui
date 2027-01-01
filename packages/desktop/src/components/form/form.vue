<template>
  <u-grid
    tag="form"
    ref="grid"
    @submit.prevent
    :cols="cols || breakpointCols"
    :class="[cls.b, bem.is('readonly', readonly)]"
  >
    <slot />
  </u-grid>
</template>

<script lang="ts" setup>
import './style'
import { useFormFields } from '@veltra/compositions'
import { bem, provideFormContext } from '@veltra/utils'
import { nextTick, toRef, useTemplateRef } from 'vue'

import type { BreakCols, FormProps, _FormExposed, FormEmits } from '../../types'
import FormItemLayout from '../form-item/form-item-layout.vue'
import { UGrid } from '../grid'

defineOptions({ name: 'UForm' })

const props = defineProps<FormProps>()

const emit = defineEmits<FormEmits>()

defineSlots<{ default?: () => any }>()

const cls = bem('form')
const formItemCls = bem('form-item')
const gridRef = useTemplateRef('grid')

const breakpointCols: BreakCols = { xs: 1, md: 2, lg: 3, xl: 4, default: 4 }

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

async function validate(keys?: string[]) {
  const valid = await runValidate(keys)
  if (!valid) {
    await nextTick()

    const errors = gridRef.value?.el?.querySelectorAll<HTMLElement>(
      `.${formItemCls.e('error-text')}`
    )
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

defineExpose<_FormExposed>({ el: toRef(() => gridRef.value?.el), validate, clearValidate, reset })
</script>
