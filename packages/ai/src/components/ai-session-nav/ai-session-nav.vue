<template>
  <nav
    v-if="items.length >= minItems && scrollable"
    :class="[cls.b, cls.m(placement)]"
    @mouseleave="hoveredKey = undefined"
  >
    <div
      v-for="(item, idx) in items"
      :key="item.key"
      :class="cls.e('item')"
      @mouseenter="hoveredKey = item.key"
    >
      <button
        type="button"
        :class="[
          cls.e('tick'),
          bem.is('active', item.key === activeKey),
          bem.is('read', activeIndex >= 0 && idx < activeIndex)
        ]"
        :data-distance="getDistance(idx)"
        :aria-label="`第 ${idx + 1} 轮：${item.question}`"
        :aria-current="item.key === activeKey ? 'true' : undefined"
        @focus="hoveredKey = item.key"
        @blur="hoveredKey === item.key && (hoveredKey = undefined)"
        @click="emit('jump', item.key)"
      />

      <div v-if="hoveredKey === item.key" role="tooltip" :class="cls.e('tooltip')">
        <div :class="cls.e('tooltip-q')">{{ item.question }}</div>
        <div v-if="item.answer" :class="cls.e('tooltip-a')">{{ item.answer }}</div>
      </div>
    </div>
  </nav>
</template>

<script lang="ts" setup>
import './style'
import { bem } from '@veltra/utils'
import { computed, ref } from 'vue'

import type { AiSessionNavEmits, AiSessionNavProps } from '../../types'

defineOptions({ name: 'UAiSessionNav' })

const {
  items,
  activeKey,
  scrollable = true,
  minItems = 3,
  placement = 'left'
} = defineProps<AiSessionNavProps>()

const emit = defineEmits<AiSessionNavEmits>()

const cls = bem('ai-session-nav')

const hoveredKey = ref<string>()

const activeIndex = computed(() => items.findIndex((item) => item.key === activeKey))

const focusIndex = computed(() => {
  const hoveredIndex = items.findIndex((item) => item.key === hoveredKey.value)
  return hoveredIndex >= 0 ? hoveredIndex : activeIndex.value
})

function getDistance(idx: number): number | undefined {
  if (focusIndex.value < 0) return undefined
  const d = Math.abs(idx - focusIndex.value)
  return d <= 2 ? d : undefined
}
</script>
