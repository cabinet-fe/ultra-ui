<template>
  <div :class="root.classList" :style="root.style">
    <slot />
  </div>
</template>

<script lang="ts" setup>
import './style'
import { resolveCardRoot } from '@veltra/ui-shared/card/root.ts'
import { computed } from 'vue'

import { bem } from '../../shared/bem'
import type { CardProps } from '../../types/card'

defineOptions({ name: 'UCard' })

const { width, integrate, size } = defineProps<CardProps>()

const cls = bem('card')

// 移动端没有 header/content/action 子区块，尺寸档位直接作用于根节点（字号 + 内边距密度）
const root = computed(() =>
  resolveCardRoot(cls, bem.is, { size: size ?? 'default', integrate, width })
)
</script>
