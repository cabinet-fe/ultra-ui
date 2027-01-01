<template>
  <UDropdown
    v-if="levels.length > 1"
    ref="dropdownRef"
    v-model:visible="visible"
    :class="cls.b"
    trigger="click"
    :direction
    :alignment
    :disabled
    width="auto"
    min-width="240px"
    :content-class="cls.e('panel')"
    @keydown="handlePanelKeyDown"
  >
    <template #trigger>
      <button
        ref="triggerBtnRef"
        type="button"
        :class="[cls.e('trigger'), bem.is('disabled', disabled)]"
        :disabled
        title="推理等级"
        aria-haspopup="dialog"
        :aria-expanded="visible"
      >
        <span :class="cls.e('trigger-label')">{{ triggerLabel }}</span>
        <UIcon :class="cls.e('trigger-arrow')">
          <ArrowDown />
        </UIcon>
      </button>
    </template>

    <template #content>
      <div :class="cls.e('card')">
        <div :class="cls.e('head')">
          <span :class="cls.e('title')">推理等级</span>
          <span :class="[cls.e('level-label'), bem.is('off', isOff)]">
            {{ activeLevel?.label ?? placeholder }}
          </span>
        </div>

        <USlider
          :class="[cls.e('slider'), bem.is('off', isOff)]"
          :min="0"
          :max="levels.length - 1"
          :step="1"
          :model-value="activeIndex"
          :disabled
          :value-text="formatLevelText"
          @update:model-value="handleSliderUpdate"
        >
          <template #background="{ value }">
            <ReasoningParticles v-if="!isOff && value === levels.length - 1" />
          </template>
        </USlider>
      </div>
    </template>
  </UDropdown>
</template>

<script lang="ts" setup>
import './style'
import { type DropdownExposed, UDropdown, UIcon, USlider } from '@veltra/desktop'
import { ArrowDown } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, ref, useTemplateRef } from 'vue'

import type { AiReasoningPickerEmits, AiReasoningPickerProps } from '../../types'
import ReasoningParticles from '../_shared/reasoning-particles.vue'

defineOptions({ name: 'UAiReasoningPicker' })

const isOffReasoning = (value: string) => value === '' || value === 'off' || value === 'none'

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
const dropdownRef = useTemplateRef<DropdownExposed>('dropdownRef')
const triggerBtnRef = useTemplateRef<HTMLButtonElement>('triggerBtnRef')
const visible = ref(false)

const selectedIndex = computed(() =>
  modelValue === undefined ? -1 : levels.findIndex((level) => level.value === modelValue)
)
const activeIndex = computed(() => (selectedIndex.value >= 0 ? selectedIndex.value : 0))
const activeLevel = computed(() =>
  selectedIndex.value >= 0 ? levels[selectedIndex.value] : undefined
)
const triggerLabel = computed(() => activeLevel.value?.label ?? placeholder)
const isOff = computed(() => (activeLevel.value ? isOffReasoning(activeLevel.value.value) : false))

const formatLevelText = (index: number) => levels[index]?.label ?? ''

const handleSliderUpdate = (val: number | [number, number]) => {
  if (disabled || typeof val !== 'number') return
  const matched = levels[val]
  if (!matched) return
  emit('update:modelValue', matched.value)
  emit('change', matched.value, matched)
}

const handlePanelKeyDown = (e: KeyboardEvent) => {
  if (e.key !== 'Escape') return
  e.preventDefault()
  dropdownRef.value?.close()
  triggerBtnRef.value?.focus({ preventScroll: true })
}
</script>
