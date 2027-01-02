<template>
  <div :class="classList" :style="style">
    <slot />
  </div>
</template>

<script lang="ts" setup>
import './style'
import { useFallbackProps } from '@veltra/compositions'
import { withUnit, type ComponentSize } from '@veltra/utils'
import { computed } from 'vue'

import { bem } from '../../shared/bem'
import type { CardProps } from '../../types/card'

defineOptions({ name: 'UCard' })

const props = defineProps<CardProps>()

const { size } = useFallbackProps([props], { size: 'default' as ComponentSize })

const cls = bem('card')

// 移动端没有 header/content/action 子区块，尺寸档位直接作用于根节点（字号 + 内边距密度）
const classList = computed(() => [cls.b, cls.m(size.value), bem.is('integrate', props.integrate)])

const style = computed(() => ({ width: withUnit(props.width, 'px') }))
</script>
