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
        <span
          :class="cls.e('icon')"
          @mouseenter="handleStepMouseenter($event, item, index)"
          @mouseleave="handleStepMouseleave"
        >
          <slot name="icon" :item="item" :index="index">
            <UIcon v-if="state.currentIndex === undefined || index < state.currentIndex">
              <Check />
            </UIcon>

            <template v-else>
              {{ index + 1 }}
            </template>
          </slot>
        </span>

        <i :class="cls.e('link')" v-if="index !== items.length - 1"></i>
      </div>

      <div :class="cls.e('content')">
        <slot name="content" :item="item" :index="index">
          {{ o(item).get(state.labelKey) }}
        </slot>
      </div>
    </li>

    <u-tip
      v-if="slots.tip"
      ref="tip"
      :trigger-dom="tipTriggerDom"
      v-model:visible="tipVisible"
      @update:visible="handleTipUpdateVisible"
    >
      <template #content>
        <UNodeRender :content="tipContent" />
      </template>
    </u-tip>
  </ol>
</template>

<script lang="ts" setup>
import './style'
import { n, o } from '@cat-kit/core'
import { useFallbackProps } from '@veltra/compositions'
import { Check } from '@veltra/icons/normal'
import {
  resolveStepCurrent,
  resolveStepsView,
  scrollCurrentStep
} from '@veltra/ui-shared/steps/state.ts'
import { bem } from '@veltra/utils'
import { computed, shallowRef, useTemplateRef, watch } from 'vue'

import type { ComponentSize, StepsEmits, StepsProps, StepsSlotScope } from '../../types'
import { UIcon } from '../icon'
import { UNodeRender } from '../node-render'
import { UTip } from '../tip'

defineOptions({ name: 'USteps' })

const props = defineProps<StepsProps>()

const emit = defineEmits<StepsEmits>()

const slots = defineSlots<{
  icon?: (scope: StepsSlotScope) => any
  content?: (scope: StepsSlotScope) => any
  tip?: (scope: StepsSlotScope) => any
}>()

const cls = bem('steps')

const { size } = useFallbackProps([props], { size: 'default' as ComponentSize })

function readField(item: Record<string, any>, key: string) {
  return o(item).get(key)
}

const state = computed(() =>
  resolveStepsView(cls, bem.is, props, size.value, {
    read: readField,
    clamp: (index, last) => n(index).range(0, last)
  })
)

const stepsRef = useTemplateRef('steps')

watch(
  () => state.value.currentIndex,
  (index) => {
    scrollCurrentStep(stepsRef.value, index, props.direction, {
      behavior: 'smooth',
      block: 'center'
    })
  }
)

function handleStepClick(item: Record<string, any>, index: number) {
  emit('item-click', item, index)
  emit('update:current', resolveStepCurrent(item, index, props.currentKey, readField))
}

const tipVisible = shallowRef(false)
const tipTriggerDom = shallowRef<HTMLElement>()
const tipContent = shallowRef()

function handleStepMouseenter(event: MouseEvent, item: Record<string, any>, index: number) {
  if (!slots.tip) return
  tipTriggerDom.value = event.target as HTMLElement
  tipVisible.value = true
  tipContent.value = slots.tip?.({ item, index })
}

let timer: number | undefined = undefined
function closeTip() {
  timer = setTimeout(() => {
    tipVisible.value = false
    tipContent.value = undefined
    tipTriggerDom.value = undefined
  }, 250)
}

function handleTipUpdateVisible(visible: boolean) {
  visible && clearTimeout(timer)
}

function handleStepMouseleave() {
  if (!slots.tip) return
  closeTip()
}
</script>
