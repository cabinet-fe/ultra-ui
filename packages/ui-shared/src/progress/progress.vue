<template>
  <div :class="className">
    <div :class="cls.e('bar-wrap')" v-if="!circle">
      <div :class="cls.e('bar')" :style="{ width: percentage + '%' }">
        <slot v-bind="{ percentage, type: colorType }">{{ percentage }}%</slot>
      </div>
    </div>

    <div
      v-else
      :class="cls.e('circle')"
      :style="{ height: withUnit(size, 'px'), width: withUnit(size, 'px') }"
    >
      <svg viewBox="0 0 100 100">
        <circle
          :class="cls.e('circle-track')"
          cx="50"
          cy="50"
          :r="r"
          fill="none"
          stroke="#f5f8fa"
          stroke-width="8"
        />
        <circle
          :class="cls.e('circle-ring')"
          cx="50"
          cy="50"
          :r="r"
          fill="none"
          :stroke="stroke"
          stroke-width="8"
          :stroke-dasharray="dashArray"
          :stroke-dashoffset="offset"
          :stroke-linecap="percentage === 0 ? undefined : 'round'"
        />
      </svg>

      <div :class="cls.e('circle-content')">
        <slot v-bind="{ percentage, type: colorType }"> {{ percentage }}% </slot>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { n } from '@cat-kit/core'
import { makeBEM, withUnit, type ColorType } from '@veltra/utils'
import { computed } from 'vue'

import type { ProgressBaseProps } from './types'

const {
  bemPrefix,
  type: typeProp = 'primary',
  circle = false,
  percentage: percentageProp,
  size
} = defineProps<{ bemPrefix: 'u-' | 'um-' } & ProgressBaseProps>()

defineSlots<{ default: (props: { percentage: number; type: ColorType }) => any }>()

const bem = makeBEM(bemPrefix)
const cls = bem('progress')

const percentage = computed(() => n(percentageProp ?? 0).range(0, 100))

const colorType = computed<ColorType>(() =>
  typeof typeProp === 'function' ? typeProp(percentage.value) : typeProp
)

const className = computed(() => [cls.b, bem.is('circle', circle), cls.m(colorType.value)])

const stroke = computed(() => `var(--u-color-${colorType.value})`)

const r = 44
const c = 2 * Math.PI * r
const offset = c / 4

const dashArray = computed(() => {
  const dashLen = (c * percentage.value) / 100
  return `${dashLen}, ${c - dashLen}`
})
</script>
