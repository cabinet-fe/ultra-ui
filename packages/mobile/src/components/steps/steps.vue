<template>
  <ol :class="state.className" ref="steps">
    <li
      v-for="(item, index) in items"
      :key="index"
      :class="[
        cls.e('item'),
        bem.is('current', index === state.currentIndex),
        bem.is('finished', state.currentIndex === undefined || index < state.currentIndex),
        bem.is('wait', state.currentIndex !== undefined && index > state.currentIndex)
      ]"
      @click="handleStepClick(item, index)"
    >
      <div :class="cls.e('node')">
        <span :class="cls.e('icon')">
          <slot name="icon" :item="item" :index="index">
            <Check v-if="state.currentIndex === undefined || index < state.currentIndex" />

            <template v-else>
              {{ index + 1 }}
            </template>
          </slot>
        </span>

        <i :class="cls.e('link')" v-if="index !== items.length - 1"></i>
      </div>

      <div :class="cls.e('content')">
        <slot name="content" :item="item" :index="index">
          {{ item[state.labelKey] }}
        </slot>
      </div>
    </li>
  </ol>
</template>

<script lang="ts" setup>
import './style'
import { Check } from '@veltra/icons/normal'
import {
  resolveStepCurrent,
  resolveStepsView,
  scrollCurrentStep
} from '@veltra/ui-shared/steps/state.ts'
import { computed, useTemplateRef, watch } from 'vue'

import { bem } from '../../shared/bem'
import type { StepsEmits, StepsProps, StepsSlotScope } from '../../types/steps'

defineOptions({ name: 'USteps' })

const props = defineProps<StepsProps>()

const emit = defineEmits<StepsEmits>()

defineSlots<{ icon?: (scope: StepsSlotScope) => any; content?: (scope: StepsSlotScope) => any }>()

const cls = bem('steps')

function readField(item: Record<string, any>, key: string) {
  return item[key]
}

const state = computed(() =>
  resolveStepsView(cls, bem.is, props, props.size, {
    read: readField,
    clamp: (index, last) => Math.min(Math.max(index, 0), last)
  })
)

const stepsRef = useTemplateRef('steps')

watch(
  () => state.value.currentIndex,
  (index) => {
    scrollCurrentStep(stepsRef.value, index, props.direction, {
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center'
    })
  }
)

function handleStepClick(item: Record<string, any>, index: number) {
  emit('item-click', item, index)
  emit('update:current', resolveStepCurrent(item, index, props.currentKey, readField))
}
</script>
