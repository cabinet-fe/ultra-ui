<template>
  <AiDropdownSelect
    v-if="levels.length > 1"
    :class="cls.b"
    :options
    :model-value="modelValue"
    :placeholder
    :direction
    :alignment
    :disabled
    min-width="140px"
    label="推理等级"
    :panel-class="cls.e('panel')"
    @select="handleSelect"
  >
    <template #trigger="{ visible, selected, listboxId, handleKeyDown }">
      <button
        type="button"
        :class="[cls.e('trigger'), bem.is('disabled', disabled)]"
        :disabled
        title="推理等级"
        aria-haspopup="listbox"
        :aria-expanded="visible"
        :aria-controls="listboxId"
        @keydown="handleKeyDown"
      >
        <span :class="cls.e('trigger-label')">{{ selected?.label ?? placeholder }}</span>
        <UIcon :class="cls.e('trigger-arrow')">
          <ArrowDown />
        </UIcon>
      </button>
    </template>

    <template #option="{ option, active }">
      <div :class="[cls.e('option'), bem.is('active', active)]">
        <span :class="cls.e('option-label')">{{ option.label }}</span>
        <UIcon v-if="active" :class="cls.e('check')">
          <Check />
        </UIcon>
      </div>
    </template>
  </AiDropdownSelect>
</template>

<script lang="ts" setup>
import './style'
import { UIcon } from '@veltra/desktop'
import { ArrowDown, Check } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed } from 'vue'

import type { AiReasoningPickerEmits, AiReasoningPickerProps } from '../../types'
import AiDropdownSelect, { type AiDropdownSelectOption } from '../_shared/ai-dropdown-select.vue'

defineOptions({ name: 'UAiReasoningPicker' })

const {
  levels,
  modelValue,
  placeholder = '推理',
  direction = 'top',
  alignment = 'end',
  disabled = false
} = defineProps<AiReasoningPickerProps>()

const emit = defineEmits<AiReasoningPickerEmits>()

const cls = bem('ai-reasoning-picker')

const options = computed<AiDropdownSelectOption[]>(() =>
  levels.map((level) => ({ value: level.value, label: level.label }))
)

const handleSelect = (option: AiDropdownSelectOption) => {
  if (disabled) return
  const matched = levels.find((level) => level.value === option.value)
  emit('update:modelValue', option.value)
  if (matched) emit('change', matched.value, matched)
}
</script>
