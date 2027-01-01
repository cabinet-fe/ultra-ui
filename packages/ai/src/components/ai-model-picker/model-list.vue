<template>
  <UScroll :class="cls.e('list-wrap')">
    <div
      ref="listbox"
      :id="listboxId"
      :class="cls.e('list')"
      role="listbox"
      tabindex="-1"
      aria-label="选择模型"
      :aria-activedescendant="activeOptionId"
      @keydown="handleKeyDown"
    >
      <div
        v-for="(item, index) in models"
        :id="`${listboxId}-opt-${index}`"
        :key="item.id"
        role="option"
        :aria-selected="item.id === modelValue"
        :class="[
          cls.e('option'),
          bem.is('active', item.id === modelValue),
          bem.is('highlighted', index === activeIndex)
        ]"
        @mouseenter="activeIndex = index"
        @click="emit('select', item)"
      >
        <div :class="cls.e('option-body')">
          <div :class="cls.e('option-head')">
            <span :class="cls.e('option-label')">{{ item.label ?? item.id }}</span>
            <UIcon v-if="item.id === modelValue" :class="cls.e('option-check')">
              <Check />
            </UIcon>
          </div>
          <div v-if="item.description" :class="cls.e('option-desc')">
            {{ item.description }}
          </div>
        </div>
      </div>
    </div>
  </UScroll>
</template>

<script lang="ts" setup>
import './style'
import { UIcon, UScroll } from '@veltra/desktop'
import { Check } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, onMounted, shallowRef, useTemplateRef } from 'vue'

import type { ChatModel } from '../../providers'

const { models, modelValue, listboxId } = defineProps<{
  models: ChatModel[]
  modelValue?: string
  listboxId: string
}>()

const emit = defineEmits<{ select: [model: ChatModel]; escape: [] }>()

const cls = bem('ai-model-picker')
const listboxRef = useTemplateRef('listbox')
const activeIndex = shallowRef(
  Math.max(
    0,
    models.findIndex((item) => item.id === modelValue)
  )
)

const activeOptionId = computed(() =>
  activeIndex.value >= 0 && activeIndex.value < models.length
    ? `${listboxId}-opt-${activeIndex.value}`
    : undefined
)

const handleKeyDown = (e: KeyboardEvent) => {
  const len = models.length
  if (!len) return
  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault()
      activeIndex.value = (activeIndex.value + 1) % len
      break
    case 'ArrowUp':
      e.preventDefault()
      activeIndex.value = (activeIndex.value - 1 + len) % len
      break
    case 'Home':
      e.preventDefault()
      activeIndex.value = 0
      break
    case 'End':
      e.preventDefault()
      activeIndex.value = len - 1
      break
    case 'Enter':
    case ' ': {
      e.preventDefault()
      const current = models[activeIndex.value]
      if (current) emit('select', current)
      break
    }
    case 'Escape':
      e.preventDefault()
      e.stopPropagation()
      emit('escape')
      break
  }
}

onMounted(() => {
  listboxRef.value?.focus({ preventScroll: true })
})

defineExpose({ handleKeyDown })
</script>
