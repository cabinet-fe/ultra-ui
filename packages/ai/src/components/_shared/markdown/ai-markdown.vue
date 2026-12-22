<template>
  <div :class="[cls.b, bem.is('streaming', !final), bem.is('animated', animated)]">
    <BlockItem
      v-for="node in blocks"
      :key="node.id"
      :node="node"
      :version="node.version"
      :renderer="renderer"
    />
  </div>
</template>

<script lang="ts" setup>
import { bem } from '@veltra/utils'
import {
  createMarkdownEngine,
  createMarkdownRenderer,
  parseMarkdown,
  type BlockNode,
  type MarkdownEngine,
  type MarkdownRenderer
} from 'smooth-mark'
import {
  defineComponent,
  onBeforeUnmount,
  ref,
  shallowRef,
  watch,
  type PropType,
  type VNodeChild
} from 'vue'

import type { AiMarkdownOptions } from '../../../types/ai-markdown'
import { createDefaultRenderer, DEFAULT_EXTENSIONS } from './renderers'

defineOptions({ name: 'AiMarkdown' })

const {
  content,
  final = true,
  options
} = defineProps<{ content: string; final?: boolean; options?: AiMarkdownOptions }>()

const emit = defineEmits<{ 'preview-image': [src: string, alt?: string] }>()

/**
 * 顶层块隔离组件：依赖 (node, version, renderer) 三项引用/标量比较，
 * 闭合块未变更时 Vue 跳过重渲染，流式追加不会闪烁或重建已有 DOM。
 */
const BlockItem = defineComponent({
  name: 'AiMarkdownBlock',
  props: {
    node: { type: Object as PropType<BlockNode>, required: true },
    version: { type: Number, required: true },
    renderer: { type: Object as PropType<MarkdownRenderer<VNodeChild>>, required: true }
  },
  setup(props) {
    return () => props.renderer.renderNode(props.node)
  }
})

const cls = bem('ai-md')

const animated = ref(!final)
const blocks = shallowRef<readonly BlockNode[]>([])
const renderer = shallowRef<MarkdownRenderer<VNodeChild>>(buildRenderer())

watch(
  () => final,
  (isFinal) => {
    if (!isFinal) animated.value = true
  }
)

let engine: MarkdownEngine | null = null
let prevContent = ''

function buildRenderer(): MarkdownRenderer<VNodeChild> {
  return createMarkdownRenderer<VNodeChild>({
    renderer: createDefaultRenderer({
      openLinksInNewTab: options?.openLinksInNewTab ?? true,
      onPreviewImage: (src, alt) => emit('preview-image', src, alt),
      customRenderer: options?.renderer
    }),
    fallback: options?.fallback,
    // 块级隔离已由 BlockItem 按 (id, version) 承担，关闭内部缓存避免 VNode 复用告警
    cache: false
  })
}

function getParseOptions() {
  return {
    extensions: options?.extensions ?? DEFAULT_EXTENSIONS,
    decodeEntity: options?.decodeEntity
  }
}

function disposeEngine() {
  engine = null
  prevContent = ''
}

function syncContent(nextContent: string, isFinal: boolean, rebuildEngine: boolean) {
  if (isFinal) {
    disposeEngine()
    blocks.value = nextContent ? parseMarkdown(nextContent, getParseOptions()) : []
    return
  }

  if (!engine || rebuildEngine) {
    engine = createMarkdownEngine({
      ...getParseOptions(),
      inlineUnclosed: options?.inlineUnclosed ?? 'optimistic',
      trackPatches: false
    })
    prevContent = ''
  }

  if (nextContent.startsWith(prevContent)) {
    const delta = nextContent.slice(prevContent.length)
    if (delta) engine.write(delta)
  } else {
    engine.reset()
    if (nextContent) engine.write(nextContent)
  }

  prevContent = nextContent
  // engine.nodes 原地变异；浅拷贝数组保证触发顶层更新，同时保留所有 BlockNode 原引用
  blocks.value = engine.nodes.slice()
}

watch([() => options?.openLinksInNewTab, () => options?.renderer, () => options?.fallback], () => {
  renderer.value = buildRenderer()
})

watch(
  [
    () => content,
    () => final,
    () => options?.extensions,
    () => options?.decodeEntity,
    () => options?.inlineUnclosed
  ],
  ([nextContent, isFinal, nextExt, nextDecode, nextUnclosed], oldValues) => {
    const rebuildEngine =
      !!oldValues &&
      (nextExt !== oldValues[2] || nextDecode !== oldValues[3] || nextUnclosed !== oldValues[4])
    syncContent(nextContent, isFinal, rebuildEngine)
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  disposeEngine()
})
</script>
