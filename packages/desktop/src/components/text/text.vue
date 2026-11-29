<template>
  <p :class="view.classList" :style="view.style">
    <UNodeRender :content="getTextVNode()" ref="aa" />
  </p>
</template>

<script lang="ts" setup>
import './style'
import { resolveTextView } from '@veltra/ui-shared/text/view.ts'
import { bem, getHighlightChunks, isTextNode } from '@veltra/utils'
import { computed, createTextVNode, h, useSlots, type VNode } from 'vue'

import type { TextProps } from '../../types'
import { UNodeRender } from '../node-render'

defineOptions({ name: 'UText' })

const props = defineProps<TextProps>()

const view = computed(() => resolveTextView(bem('text'), bem.is, props))

const slots = useSlots()
const getTextVNode = () => {
  const nodes = slots.default?.()
  if (!nodes?.length) return undefined

  // 只允许渲染文本
  const textNodes = nodes.filter((node) => isTextNode(node))

  const { highlight } = props

  if (!highlight) {
    return textNodes
  }

  return textNodes.reduce((nodes, textNode) => {
    const chunks = getHighlightChunks(
      textNode.children as string,
      Array.isArray(highlight) ? highlight : [highlight]
    )

    chunks.forEach((chunk) => {
      if (chunk.highlight) {
        nodes.push(h('mark', chunk.text))
      } else {
        nodes.push(createTextVNode(chunk.text))
      }
    })

    return nodes
  }, [] as VNode[])
}
</script>
