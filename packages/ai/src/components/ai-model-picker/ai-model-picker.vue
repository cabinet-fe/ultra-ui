<template>
  <AiDropdownSelect
    v-if="models.length"
    :class="cls.b"
    :options
    :model-value="modelValue"
    :placeholder
    :direction
    :alignment
    :disabled
    min-width="240px"
    label="选择模型"
    :panel-class="cls.e('panel')"
    @select="handleSelect"
  >
    <template #trigger="{ visible, selected, listboxId, handleKeyDown }">
      <button
        type="button"
        :class="[cls.e('trigger'), bem.is('disabled', disabled)]"
        :disabled
        aria-haspopup="listbox"
        :aria-expanded="visible"
        :aria-controls="listboxId"
        @keydown="handleKeyDown"
      >
        <span :class="cls.e('trigger-label')">
          {{ selected?.label ?? modelValue ?? placeholder }}
        </span>
        <UIcon :class="cls.e('trigger-arrow')">
          <ArrowDown />
        </UIcon>
      </button>
    </template>
  </AiDropdownSelect>
</template>

<script lang="ts" setup>
import './style'
import { UIcon } from '@veltra/desktop'
import { ArrowDown } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed } from 'vue'

import type { AiModelPickerEmits, AiModelPickerProps } from '../../types'
import AiDropdownSelect, { type AiDropdownSelectOption } from '../_shared/ai-dropdown-select.vue'

defineOptions({ name: 'UAiModelPicker' })

const {
  models,
  modelValue,
  placeholder = '模型',
  direction = 'top',
  alignment = 'end',
  disabled = false
} = defineProps<AiModelPickerProps>()

const emit = defineEmits<AiModelPickerEmits>()

const cls = bem('ai-model-picker')

const options = computed<AiDropdownSelectOption[]>(() =>
  models.map((item) => ({
    value: item.id,
    label: item.label ?? item.id,
    description: item.description
  }))
)

const handleSelect = (option: AiDropdownSelectOption) => {
  if (disabled) return
  const matched = models.find((m) => m.id === option.value)
  emit('update:modelValue', option.value)
  if (matched) emit('change', matched.id, matched)
}
</script>
