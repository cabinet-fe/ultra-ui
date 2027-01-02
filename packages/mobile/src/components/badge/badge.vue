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
import { useFallbackProps } from '@veltra/compositions'
import type { ComponentSize } from '@veltra/utils'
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

const props = defineProps<BadgeProps>()

const { size } = useFallbackProps([props], { size: 'default' as ComponentSize })

const badgeValue = computed(() => {
  if (props.dot) return ''
  const max = props.max ?? 99
  if (typeof props.value === 'number' && typeof max === 'number') {
    return props.value > max ? `${max}+` : props.value
  }
  return props.value
})

const supClass = computed(() => {
  const pos = props.position
  return [
    cls.e('sup'),
    props.type && cls.m('color-' + props.type),
    cls.m(size.value),
    pos && pos !== 'top-right' && cls.em('sup', pos),
    bem.is('dot', props.dot),
    bem.is('inset', props.inset),
    bem.is('circular', props.overlap === 'circular')
  ]
})

const supStyle = computed<BadgeStyle | undefined>(() => {
  const { color, offset } = props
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
