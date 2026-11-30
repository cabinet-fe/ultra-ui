<template>
  <div :class="[cls.b, bem.is('standalone', !slots.default)]">
    <slot />
    <sup v-if="!hidden" :class="[supClass, bem.is('standalone', !slots.default)]" :style="supStyle">
      {{ badgeValue }}
    </sup>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { computed, useSlots, type CSSProperties } from 'vue'

import { bem } from '../../shared/bem'
import type { BadgeProps } from '../../types/badge'

defineOptions({ name: 'UBadge' })

type BadgeStyle = CSSProperties & { '--um-badge-ox'?: string; '--um-badge-oy'?: string }

const formatOffset = (val: number | string) => {
  if (val === 0 || val === '0') return '0px'
  return typeof val === 'number' ? `${val}px` : val
}

const cls = bem('badge')
const slots = useSlots()

const {
  value,
  type,
  color,
  hidden = false,
  max = 99,
  dot = false,
  size = 'default',
  position = 'top-right',
  offset,
  inset = false,
  overlap = 'rectangular'
} = defineProps<BadgeProps>()

const badgeValue = computed(() => {
  if (dot) return ''
  if (typeof value === 'number' && typeof max === 'number') {
    return value > max ? `${max}+` : value
  }
  return value
})

const supClass = computed(() => {
  return [
    cls.e('sup'),
    type && cls.m('color-' + type),
    cls.m(size),
    position !== 'top-right' && cls.em('sup', position),
    bem.is('dot', dot),
    bem.is('inset', inset),
    bem.is('circular', overlap === 'circular')
  ]
})

const supStyle = computed<BadgeStyle | undefined>(() => {
  if (!color && !offset) return undefined

  const style: BadgeStyle = {}
  if (color) style.backgroundColor = color
  if (offset) {
    style['--um-badge-ox'] = formatOffset(offset[0])
    style['--um-badge-oy'] = formatOffset(offset[1])
  }
  return style
})
</script>
