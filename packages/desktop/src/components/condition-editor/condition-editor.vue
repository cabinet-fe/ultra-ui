<template>
  <FormControl>
    <div v-bind="$attrs" :class="className" @keydown="onKeydown">
      <ConditionGroup
        :group="rootGroup"
        :fields="props.fields"
        :size
        :disabled
        :readonly
        @update:group="model = copy($event)"
        @mention="onMention"
      />

      <VariablePicker
        ref="pickerRef"
        :visible="pickerVisible"
        :trigger-dom="pickerTriggerDom"
        :variables="props.variables"
        :filter="pickerFilter"
        :selectable-levels="'leaf'"
        @select="onPickerSelect"
        @dismiss="onPickerDismiss"
        @update:visible="onPickerVisibleChange"
      />
    </div>
    <template #preview="{ value }">{{ formatGroup(value) }}</template>
  </FormControl>
</template>

<script lang="ts" setup>
import './style'
import { copy } from '@cat-kit/core'
import { useFormControl } from '@veltra/compositions'
import { bem } from '@veltra/utils'
import { computed, shallowRef, useTemplateRef } from 'vue'

import type { ConditionEditorProps, ConditionExpression } from '../../types'
import VariablePicker from '../expression-editor/components/variable-picker.vue'
import ConditionGroup from './components/condition-group.vue'
import type { MentionPayload } from './components/condition-row.vue'
import { createEmptyGroup } from './core/evaluator'
import { getOperatorDef } from './core/operators'

defineOptions({ name: 'UConditionEditor', inheritAttrs: false })

const props = withDefaults(defineProps<ConditionEditorProps>(), {
  fields: () => [],
  // Boolean prop 缺省会被 Vue 归一成 false，挡住 UForm 下发的 disabled / readonly，须显式留 undefined
  disabled: undefined,
  readonly: undefined
})

const localModel = defineModel<ConditionExpression>()
const { model, FormControl, size, disabled, readonly } = useFormControl(props, localModel)

const cls = bem('condition-editor')
const className = computed(() => [
  cls.b,
  cls.m(size.value),
  bem.is('disabled', disabled.value),
  bem.is('readonly', readonly.value)
])

const rootGroup = computed(() => model.value ?? createEmptyGroup())

function formatGroup(group: ConditionExpression): string {
  return (
    group.children
      .map((node, index) => {
        const prefix = index ? ` ${(group.connectors[index - 1] ?? 'and').toUpperCase()} ` : ''
        if (node.type === 'group') return `${prefix}(${formatGroup(node)})`
        const field = props.fields.find((item) => item.value === node.field)
        const operator = getOperatorDef(field?.type ?? 'string', node.operator)
        const label = `${prefix}${field?.label ?? node.field} ${operator?.label ?? node.operator}`
        if (operator?.needValue === false) return label
        const { value } = node
        const text =
          value.kind === 'variable'
            ? value.name
            : (field?.enumOptions?.find((item) => item.value === value.value)?.label ?? value.value)
        return `${label} ${text}`
      })
      .join('') || '暂无条件'
  )
}

const pickerRef = useTemplateRef<{ handleKeydown: (e: KeyboardEvent) => boolean }>('pickerRef')
const pickerVisible = shallowRef(false)
const pickerTriggerDom = shallowRef<HTMLElement | undefined>(undefined)
const pickerFilter = shallowRef('')
const mentionTarget = shallowRef<MentionPayload | null>(null)

function onMention(payload: MentionPayload) {
  if (disabled.value || readonly.value) return
  mentionTarget.value = payload
  pickerTriggerDom.value = payload.triggerDom
  pickerFilter.value = ''
  pickerVisible.value = true
}

function onPickerSelect(item: { label: string; value: string }) {
  mentionTarget.value?.setValue({ kind: 'variable', name: item.value })
  pickerVisible.value = false
  mentionTarget.value = null
}

function onPickerDismiss() {
  pickerVisible.value = false
  mentionTarget.value = null
}

function onPickerVisibleChange(v: boolean) {
  if (!v) {
    pickerVisible.value = false
    mentionTarget.value = null
  }
}

function onKeydown(e: KeyboardEvent) {
  if (disabled.value || readonly.value) return
  if (pickerVisible.value) {
    const handled = pickerRef.value?.handleKeydown(e)
    if (handled) {
      e.preventDefault()
    }
  }
}
</script>
