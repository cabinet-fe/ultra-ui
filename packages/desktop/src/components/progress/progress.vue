<template>
  <div :class="className">
    <div :class="cls.e('bar-wrap')" v-if="!circle">
      <div :class="cls.e('bar')" :style="{ width: percentage + '%' }"></div>
      <!-- 文本固定居中于轨道：底层正文色，填充段再叠一层白色并按进度裁剪，进度很小时也不会被裁掉 -->
      <div :class="cls.e('text')">
        <slot v-bind="{ percentage, type }">{{ percentage }}%</slot>
      </div>
      <div
        :class="[cls.e('text'), cls.em('text', 'on-bar')]"
        :style="{ clipPath: `inset(0 ${100 - percentage}% 0 0)` }"
        aria-hidden="true"
      >
        <slot v-bind="{ percentage, type }">{{ percentage }}%</slot>
      </div>
    </div>

    <div
      v-else
      :class="cls.e('circle')"
      :style="{ height: withUnit(size, 'px'), width: withUnit(size, 'px') }"
    >
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" :r="r" fill="none" stroke="#f5f8fa" stroke-width="8" />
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
        <slot v-bind="{ percentage, type }"> {{ percentage }}% </slot>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { n } from '@cat-kit/core'
import { bem, withUnit, type ColorType } from '@veltra/utils'
import { computed } from 'vue'

import type { ProgressProps } from '../../types'

defineOptions({ name: 'UProgress' })

const props = withDefaults(defineProps<ProgressProps>(), { type: 'primary', circle: false })

defineSlots<{ default: (props: { percentage: number; type: ColorType }) => any }>()

const cls = bem('progress')

const percentage = computed(() => {
  return n(props.percentage ?? 0).range(0, 100)
})

const type = computed<ColorType>(() => {
  const { type } = props
  return typeof type === 'function' ? type(percentage.value) : type
})

const className = computed(() => {
  return [cls.b, bem.is('circle', props.circle), cls.m(type.value)]
})

const stroke = computed(() => {
  return `var(--u-color-${type.value})`
})

const r = 44
const c = 2 * Math.PI * r
const offset = c / 4

const dashArray = computed(() => {
  const dashLen = (c * percentage.value) / 100
  return `${dashLen}, ${c - dashLen}`
})
</script>
