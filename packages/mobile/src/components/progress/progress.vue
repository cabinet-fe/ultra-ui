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
        <circle
          :class="cls.e('circle-track')"
          cx="50"
          cy="50"
          :r="r"
          fill="none"
          stroke-width="8"
        />
        <circle
          :class="cls.e('circle-ring')"
          cx="50"
          cy="50"
          :r="r"
          fill="none"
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
import { withUnit } from '@veltra/utils'
import type { ColorType } from '@veltra/utils'
import { computed } from 'vue'

import { bem } from '../../shared/bem'
import type { ProgressProps } from '../../types/progress'

defineOptions({ name: 'UProgress' })

const props = withDefaults(defineProps<ProgressProps>(), { type: 'primary' })

defineSlots<{ default: (props: { percentage: number; type: ColorType }) => any }>()

const cls = bem('progress')

const percentage = computed(() => {
  return Math.min(100, Math.max(0, props.percentage ?? 0))
})

const type = computed<ColorType>(() => {
  const { type } = props
  return typeof type === 'function' ? type(percentage.value) : type
})

const className = computed(() => {
  return [cls.b, bem.is('circle', props.circle), cls.m(type.value)]
})

const r = 44
const c = 2 * Math.PI * r
const offset = c / 4

const dashArray = computed(() => {
  const dashLen = (c * percentage.value) / 100
  return `${dashLen}, ${c - dashLen}`
})
</script>
