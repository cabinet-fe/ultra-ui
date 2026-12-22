<template>
  <div :class="[cls.b, bem.is('expanded', expanded)]">
    <button type="button" :class="cls.e('header')" :aria-expanded="expanded" @click="toggle">
      <ThinkingIcon :active="thinking" />
      <span :class="[cls.e('title'), thinking && 'u-shine']">
        {{ reasoningTitle }}
      </span>
      <!-- 折叠态在头部右侧滚动展示最新一行思考 -->
      <span v-if="latestLine" :class="cls.e('line')">
        {{ latestLine }}
      </span>
      <UIcon :class="cls.e('chevron')"><ArrowRight /></UIcon>
    </button>
    <!-- 折叠时完全卸载内容 DOM：思考文本可能很长，常驻挂载浪费内存与渲染成本 -->
    <div v-if="expanded" :class="cls.e('content')">
      <UScroll
        ref="scrollRef"
        container-style="max-height: 220px"
        @scroll="handleScroll"
        @wheel.passive="handleWheel"
        @pointerdown="handlePointerDown"
        @touchstart.passive="handleTouchStart"
        @keydown="handleKeyDown"
      >
        <div :class="cls.e('text')">
          <slot>{{ renderedContent }}</slot>
        </div>
      </UScroll>
    </div>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { UIcon, UScroll } from '@veltra/desktop'
import { ArrowRight } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, useTemplateRef, watch } from 'vue'

import type { AiReasoningProps } from '../../types'
import { useAiLocale } from '../_shared/di'
import { formatDuration } from '../_shared/format-duration'
import ThinkingIcon from '../_shared/thinking-icon.vue'
import { lastNonEmptyLine } from '../_shared/tool-format'
import { useAutoDisclosure } from '../_shared/use-auto-disclosure'
import { useStickScroll } from '../_shared/use-stick-scroll'
import { useStreamThrottle } from '../_shared/use-stream-throttle'

defineOptions({ name: 'UAiReasoning' })

const {
  content,
  thinking = false,
  durationMs,
  defaultExpanded = false
} = defineProps<AiReasoningProps>()

defineSlots<{ default(): unknown }>()

const cls = bem('ai-reasoning')
const locale = useAiLocale()

const { expanded, toggle: toggleDisclosure } = useAutoDisclosure({
  autoExpanded: () => false,
  defaultExpanded
})

/** 折叠头标题：思考中 → 思考中…；结束后计时够长才报耗时，秒级以下的「思考了 0s」没有信息量 */
const reasoningTitle = computed(() => {
  if (thinking) return `${locale.value.thinking}…`
  if (durationMs != null && durationMs >= 1000) return `思考了 ${formatDuration(durationMs)}`
  return locale.value.thoughtProcess
})

const renderedContent = useStreamThrottle(
  () => content,
  () => thinking
)

/** 折叠时头部右侧滚动展示的最新一行思考：取最后一行非空文本，随流式输出节流刷新 */
const latestLine = computed(() => {
  if (!thinking || expanded.value) return ''
  return lastNonEmptyLine(renderedContent.value)
})

/** 思考内容滚动区：展开且流式输出时吸附底部，始终展示最新思考 */
const scrollRef = useTemplateRef<InstanceType<typeof UScroll>>('scrollRef')

/** 思考区吸底内核：区内滚动内容只在尾部增长，直接按位置判定触底（无需方向感知） */
const {
  stuck,
  handleScroll,
  handleWheel,
  handlePointerDown,
  handleTouchStart,
  handleKeyDown,
  scrollToBottomIfStuck
} = useStickScroll({ getScroller: () => scrollRef.value ?? undefined, bottomThreshold: 8 })

const toggle = async () => {
  toggleDisclosure()
  if (!expanded.value) return
  // 重新展开时恢复吸附并定位到最新思考
  stuck.value = true
  await scrollToBottomIfStuck()
}

watch(renderedContent, async () => {
  if (!thinking || !expanded.value) return
  await scrollToBottomIfStuck()
})
</script>
