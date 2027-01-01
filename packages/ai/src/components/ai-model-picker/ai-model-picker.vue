<template>
  <UDropdown
    v-if="models.length"
    ref="dropdownRef"
    v-model:visible="visible"
    :class="cls.b"
    trigger="click"
    :direction
    :alignment
    :disabled
    width="auto"
    :min-width="panelMode === 'card' ? '264px' : '240px'"
    :content-class="[cls.e('panel'), bem.is('list', panelMode === 'list')]"
    @keydown="handleOuterKeyDown"
  >
    <template #trigger>
      <button
        ref="triggerBtnRef"
        type="button"
        :class="[cls.e('trigger'), bem.is('disabled', disabled)]"
        :disabled
        :aria-haspopup="hasSlider ? 'dialog' : 'listbox'"
        :aria-expanded="visible"
        :aria-controls="panelMode === 'list' ? listboxId : undefined"
        @keydown="handleTriggerKeyDown"
      >
        <span :class="cls.e('trigger-label')">{{ triggerLabel }}</span>
        <span v-if="activeLevel" :class="[cls.e('trigger-level'), bem.is('off', isOff)]">
          {{ activeLevel.label }}
        </span>
        <UIcon :class="cls.e('trigger-arrow')">
          <ArrowDown />
        </UIcon>
      </button>
    </template>

    <template #content>
      <div v-if="panelMode === 'card'" :class="cls.e('card')">
        <div :class="cls.e('head')">
          <UDropdown
            ref="listDropdownRef"
            v-model:visible="listVisible"
            trigger="click"
            direction="right"
            alignment="start"
            :disabled
            width="auto"
            min-width="240px"
            :content-class="[cls.e('panel'), cls.e('list-panel'), 'is-list']"
            @keydown.stop
          >
            <template #trigger>
              <button
                ref="modelBtnRef"
                type="button"
                :class="cls.e('model-btn')"
                :disabled
                aria-haspopup="listbox"
                :aria-expanded="listVisible"
                :aria-controls="listboxId"
              >
                <span :class="cls.e('model-name')">{{ triggerLabel }}</span>
                <UIcon :class="cls.e('model-arrow')">
                  <ArrowRight />
                </UIcon>
              </button>
            </template>

            <template #content>
              <ModelList
                :models
                :model-value="modelValue"
                :listbox-id="listboxId"
                @select="handleSelectModel"
                @escape="handleListEscape"
              />
            </template>
          </UDropdown>

          <span v-if="activeLevel" :class="[cls.e('level-label'), bem.is('off', isOff)]">
            {{ activeLevel.label }}
          </span>
        </div>

        <USlider
          v-if="hasSlider"
          :class="[cls.e('slider'), bem.is('off', isOff)]"
          :min="0"
          :max="levels.length - 1"
          :step="1"
          :model-value="activeLevelIndex"
          :disabled
          :value-text="formatLevelText"
          @update:model-value="handleSliderUpdate"
        >
          <template #background="{ value }">
            <ReasoningParticles v-if="!isOff && value === levels.length - 1" />
          </template>
        </USlider>
      </div>

      <ModelList
        v-else
        ref="outerListRef"
        :models
        :model-value="modelValue"
        :listbox-id="listboxId"
        @select="handleSelectModel"
        @escape="handleOuterEscape"
      />
    </template>
  </UDropdown>
</template>

<script lang="ts" setup>
import './style'
import { type DropdownExposed, UDropdown, UIcon, USlider } from '@veltra/desktop'
import { ArrowDown, ArrowRight } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, nextTick, shallowRef, useId, useTemplateRef, watch } from 'vue'

import type { ChatModel, ChatReasoningLevel } from '../../providers'
import type { AiModelPickerProps } from '../../types'
import ReasoningParticles from '../_shared/reasoning-particles.vue'
import ModelList from './model-list.vue'

defineOptions({ name: 'UAiModelPicker' })

const isOffReasoning = (value: string) => value === '' || value === 'off' || value === 'none'

function resolveLevelIndex(list: ChatReasoningLevel[], current?: string, fallback?: string) {
  if (!list.length) return -1
  if (current !== undefined) {
    const matched = list.findIndex((item) => item.value === current)
    if (matched >= 0) return matched
  }
  if (fallback !== undefined) {
    const defaultIdx = list.findIndex((item) => item.value === fallback)
    if (defaultIdx >= 0) return defaultIdx
  }
  return 0
}

const {
  models,
  placeholder = '模型',
  direction = 'top',
  alignment = 'end',
  disabled = false
} = defineProps<Omit<AiModelPickerProps, 'modelValue' | 'reasoningLevel'>>()

const modelValue = defineModel<string | undefined>()
const reasoningLevel = defineModel<string | undefined>('reasoningLevel')

const emit = defineEmits<{
  change: [value: string, model: ChatModel]
  reasoningChange: [value: string, level: ChatReasoningLevel]
}>()

const cls = bem('ai-model-picker')
const listboxId = useId()
const dropdownRef = useTemplateRef<DropdownExposed>('dropdownRef')
const listDropdownRef = useTemplateRef<DropdownExposed>('listDropdownRef')
const triggerBtnRef = useTemplateRef<HTMLButtonElement>('triggerBtnRef')
const modelBtnRef = useTemplateRef<HTMLButtonElement>('modelBtnRef')
const outerListRef = useTemplateRef<InstanceType<typeof ModelList>>('outerListRef')

const visible = shallowRef(false)
const listVisible = shallowRef(false)
const panelMode = shallowRef<'card' | 'list'>('list')

const selectedModel = computed(() => models.find((item) => item.id === modelValue.value))
const triggerLabel = computed(() => selectedModel.value?.label ?? modelValue.value ?? placeholder)
const levels = computed<ChatReasoningLevel[]>(() => selectedModel.value?.reasoningLevels ?? [])
const hasSlider = computed(() => levels.value.length > 1)

const activeLevelIndex = computed(() =>
  resolveLevelIndex(levels.value, reasoningLevel.value, selectedModel.value?.defaultReasoningLevel)
)
const activeLevel = computed(() =>
  activeLevelIndex.value >= 0 ? levels.value[activeLevelIndex.value] : undefined
)
const isOff = computed(() => (activeLevel.value ? isOffReasoning(activeLevel.value.value) : false))

const formatLevelText = (index: number) => levels.value[index]?.label ?? ''

watch(visible, (isOpen) => {
  if (isOpen) {
    panelMode.value = hasSlider.value ? 'card' : 'list'
    return
  }
  listVisible.value = false
})

const handleSliderUpdate = (val: number | [number, number]) => {
  if (disabled || typeof val !== 'number') return
  const target = levels.value[val]
  if (!target || target.value === activeLevel.value?.value) return
  reasoningLevel.value = target.value
  emit('reasoningChange', target.value, target)
}

const handleSelectModel = (model: ChatModel) => {
  if (disabled) return
  const fromNested = panelMode.value === 'card'
  modelValue.value = model.id
  emit('change', model.id, model)

  const nextLevels = model.reasoningLevels ?? []
  if (!nextLevels.length) {
    if (reasoningLevel.value !== undefined) reasoningLevel.value = undefined
  } else {
    const nextLevel =
      nextLevels[resolveLevelIndex(nextLevels, reasoningLevel.value, model.defaultReasoningLevel)]
    if (nextLevel && reasoningLevel.value !== nextLevel.value) {
      reasoningLevel.value = nextLevel.value
      emit('reasoningChange', nextLevel.value, nextLevel)
    }
  }

  if (fromNested) {
    listDropdownRef.value?.close()
    if (nextLevels.length > 1) {
      modelBtnRef.value?.focus({ preventScroll: true })
    } else {
      dropdownRef.value?.close()
      triggerBtnRef.value?.focus({ preventScroll: true })
    }
    return
  }

  if (nextLevels.length > 1) {
    panelMode.value = 'card'
    void nextTick(() => dropdownRef.value?.updateDropdown())
  } else {
    dropdownRef.value?.close()
    triggerBtnRef.value?.focus({ preventScroll: true })
  }
}

const handleListEscape = () => {
  listDropdownRef.value?.close()
  modelBtnRef.value?.focus({ preventScroll: true })
}

const handleOuterEscape = () => {
  dropdownRef.value?.close()
  triggerBtnRef.value?.focus({ preventScroll: true })
}

const handleOuterKeyDown = (e: KeyboardEvent) => {
  if (visible.value && e.key === 'Escape') {
    e.preventDefault()
    handleOuterEscape()
  }
}

const handleTriggerKeyDown = (e: KeyboardEvent) => {
  if (disabled) return
  if (!visible.value) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      dropdownRef.value?.open()
    }
    return
  }
  if (panelMode.value === 'list') {
    outerListRef.value?.handleKeyDown(e)
  } else {
    handleOuterKeyDown(e)
  }
}
</script>
