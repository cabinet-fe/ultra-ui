<template>
  <p :class="view.classList" :style="view.style">
    <template v-for="(chunk, i) of chunks" :key="i">
      <mark v-if="chunk.highlight">{{ chunk.text }}</mark>
      <template v-else>{{ chunk.text }}</template>
    </template>
  </p>
</template>

<script lang="ts" setup>
import './style'
import { resolveTextView } from '@veltra/ui-shared/text/view.ts'
import { getHighlightChunks, isTextNode } from '@veltra/utils'
import { computed, useSlots } from 'vue'

import { bem } from '../../shared/bem'
import type { TextProps } from '../../types/text'

// Text 是 Vue 保留组件名（vue/no-reserved-component-names），与 desktop 一致带 U 前缀
defineOptions({ name: 'UText' })

const props = defineProps<TextProps>()

const view = computed(() => resolveTextView(bem('text'), bem.is, props))

const slots = useSlots()

/** 只渲染文本节点；传 highlight 时按关键词切分为高亮块 */
const chunks = computed(() => {
  const text = (slots.default?.() ?? [])
    .filter(isTextNode)
    .map((node) => String(node.children))
    .join('')

  if (!text) return []
  if (!props.highlight) return [{ text }]

  return getHighlightChunks(text, [props.highlight].flat())
})
</script>
