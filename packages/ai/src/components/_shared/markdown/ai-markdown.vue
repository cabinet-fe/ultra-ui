<template>
  <div :class="[cls.b, bem.is('streaming', !final), bem.is('animated', animated)]">
    <NodeMemo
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
import { onBeforeUnmount, ref, shallowRef, watch, type VNodeChild } from 'vue'

import type { AiMarkdownOptions } from '../../../types/ai-markdown'
import { NodeMemo } from './node-memo'
import { createDefaultRenderer, resolveMarkdownExtensions } from './renderers'

defineOptions({ name: 'AiMarkdown' })

const ANIMATED_RESET_DELAY_MS = 360

const {
  content,
  final = true,
  options
} = defineProps<{ content: string; final?: boolean; options?: AiMarkdownOptions }>()

const emit = defineEmits<{ 'preview-image': [src: string, alt?: string] }>()

const cls = bem('ai-md')

const animated = ref(!final)
const blocks = shallowRef<readonly BlockNode[]>([])
const renderer = shallowRef<MarkdownRenderer<VNodeChild>>(buildRenderer())

let animatedTimer: ReturnType<typeof setTimeout> | undefined

const clearAnimatedTimer = () => {
  if (animatedTimer !== undefined) {
    clearTimeout(animatedTimer)
    animatedTimer = undefined
  }
}

watch(
  () => final,
  (isFinal) => {
    clearAnimatedTimer()
    if (!isFinal) {
      animated.value = true
      return
    }
    if (animated.value) {
      animatedTimer = setTimeout(() => {
        animated.value = false
        animatedTimer = undefined
      }, ANIMATED_RESET_DELAY_MS)
    }
  }
)

let engine: MarkdownEngine | null = null
let prevContent = ''
let lastRevision = -1

function buildRenderer(): MarkdownRenderer<VNodeChild> {
  let instance: MarkdownRenderer<VNodeChild> | undefined
  instance = createMarkdownRenderer<VNodeChild>({
    renderer: createDefaultRenderer({
      getRenderer: () => instance,
      openLinksInNewTab: options?.openLinksInNewTab ?? true,
      onPreviewImage: (src, alt) => emit('preview-image', src, alt),
      customRenderer: options?.renderer,
      highlightCode: options?.highlightCode,
      renderMath: options?.renderMath,
      transformUrl: options?.transformUrl,
      callouts: options?.callouts,
      copyToast: options?.copyToast ?? false
    }),
    fallback: options?.fallback,
    // 节点级隔离已由 NodeMemo 按 (id, version) 承担，关闭内部缓存避免 VNode 复用告警
    cache: false
  })
  return instance
}

function getParseOptions() {
  return { extensions: resolveMarkdownExtensions(options), decodeEntity: options?.decodeEntity }
}

function disposeEngine() {
  engine = null
  prevContent = ''
  lastRevision = -1
}

function syncContent(nextContent: string, isFinal: boolean, rebuildEngine: boolean) {
  if (isFinal) {
    // 流式原地封口：保留已有 AST 节点引用与 DOM，不重新 parseMarkdown 避免整树闪烁
    if (engine && !rebuildEngine && nextContent.startsWith(prevContent)) {
      const delta = nextContent.slice(prevContent.length)
      if (delta) engine.write(delta)
      engine.end()
      if (engine.revision !== lastRevision) {
        blocks.value = engine.nodes.slice()
      }
      disposeEngine()
      return
    }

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
    lastRevision = -1
  }

  if (nextContent.startsWith(prevContent)) {
    const delta = nextContent.slice(prevContent.length)
    if (delta) engine.write(delta)
  } else {
    engine.reset()
    if (nextContent) engine.write(nextContent)
  }

  prevContent = nextContent
  // 仅 revision 真实递增时才浅拷贝触发更新，避免空转 diff
  if (engine.revision !== lastRevision) {
    lastRevision = engine.revision
    blocks.value = engine.nodes.slice()
  }
}

watch(
  [
    () => options?.openLinksInNewTab,
    () => options?.renderer,
    () => options?.fallback,
    () => options?.highlightCode,
    () => options?.renderMath,
    () => options?.transformUrl,
    () => options?.callouts,
    () => options?.copyToast
  ],
  () => {
    renderer.value = buildRenderer()
  }
)

watch(
  [
    () => content,
    () => final,
    () => options?.extensions,
    () => options?.extraExtensions,
    () => options?.callouts,
    () => options?.decodeEntity,
    () => options?.inlineUnclosed
  ],
  ([nextContent, isFinal, nextExt, nextExtraExt, nextCallouts, nextDecode, nextUnclosed], old) => {
    const rebuildEngine =
      !!old &&
      (nextExt !== old[2] ||
        nextExtraExt !== old[3] ||
        nextCallouts !== old[4] ||
        nextDecode !== old[5] ||
        nextUnclosed !== old[6])
    syncContent(nextContent, isFinal, rebuildEngine)
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  clearAnimatedTimer()
  disposeEngine()
})
</script>
