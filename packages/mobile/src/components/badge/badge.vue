<template>
  <div :class="cls.b">
    <slot />
    <sup v-if="!hidden" ref="supRef" :class="classList">{{ badgeValue }}</sup>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { useFallbackProps } from '@veltra/compositions'
import { badgeSupClassList, resolveBadgeValue } from '@veltra/ui-shared/badge/badge-state.ts'
import { type ComponentSize, setStyles, zIndex } from '@veltra/utils'
import { computed, nextTick, shallowRef, watch } from 'vue'

import { bem } from '../../shared/bem'
import type { BadgeProps } from '../../types/badge'

defineOptions({ name: 'UBadge' })

const cls = bem('badge')

const props = withDefaults(defineProps<BadgeProps>(), { max: 99 })

const { size } = useFallbackProps([props], { size: 'default' as ComponentSize })

const badgeValue = computed(() => resolveBadgeValue(props))

const classList = computed(() => badgeSupClassList(cls, bem, props, size.value))

const supRef = shallowRef<HTMLElement>()

// 角标向内容末端偏移半个自身，实现悬浮角标形态；color/zIndex 需运行时写入
const setPosition = () => {
  if (supRef.value) {
    const { width, height } = supRef.value.getBoundingClientRect()
    setStyles(supRef.value, {
      transform: `translate(-${width / 2}px, -${height / 2}px)`,
      backgroundColor: props.color,
      zIndex: zIndex()
    })
  }
}

// sup 因 hidden 切换而销毁重建、或 size/dot 改变自身尺寸时，重新写入偏移
watch([supRef, () => size.value, () => props.dot], ([el]) => {
  if (!el) return
  nextTick(() => {
    setPosition()
  })
})
</script>
