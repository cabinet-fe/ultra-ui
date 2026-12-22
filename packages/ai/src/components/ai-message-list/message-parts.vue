<template>
  <template v-for="(unit, unitIdx) in renderUnits" :key="unit.key">
    <ReplyToolCard
      v-if="unit.kind === 'reply'"
      :class="processMode ? cls.e('process-reply') : undefined"
      :tool-call="unit.block.toolCall"
      :tool="resolveToolMeta(unit.block.toolCall, tools)"
      :tool-icons="toolIcons"
      :tool-icon-matcher="toolIconMatcher"
      @respond="(approved) => emit('respond', unit.block.toolCall.id, approved)"
      @open-panel="(id) => emit('open-panel', id)"
    />
    <UAiBubble
      v-else
      :class="processMode ? cls.e('process-bubble') : undefined"
      :message="unit.message"
      :content="unit.textContent"
      :is-last="isLastBubble(unit, unitIdx)"
      :show-actions="bubbleShowActions(unit, unitIdx)"
      :show-regenerate="!readonly && isLastBubble(unit, unitIdx)"
      :duration-ms="bubbleDurationMs(unit, unitIdx)"
      :renderer-props="rendererProps"
      @regenerate="emit('regenerate', unit.message.id)"
      @preview-image="(src, alt) => emit('preview-image', src, alt)"
    >
      <template v-if="unit.hasInterleavedReply" #default="{ streaming }">
        <template v-for="(part, partIdx) in unit.blocks" :key="part.key">
          <AiMarkdown
            v-if="part.kind === 'text'"
            :content="part.part.text"
            :final="!streaming || partIdx < unit.lastTextIndex"
            :options="rendererProps"
            @preview-image="(src, alt) => emit('preview-image', src, alt)"
          />
          <ReplyToolCard
            v-else
            :class="processMode ? cls.e('process-reply') : undefined"
            :tool-call="part.toolCall"
            :tool="resolveToolMeta(part.toolCall, tools)"
            :tool-icons="toolIcons"
            :tool-icon-matcher="toolIconMatcher"
            @respond="(approved) => emit('respond', part.toolCall.id, approved)"
            @open-panel="(id) => emit('open-panel', id)"
          />
        </template>
      </template>
    </UAiBubble>
  </template>
</template>

<script lang="ts" setup>
import './style'
import { bem } from '@veltra/utils'
import { computed, type Component } from 'vue'

import type { ChatAssistantMessage } from '../../chat/types'
import type { AiMarkdownOptions } from '../../types/ai-markdown'
import { AiMarkdown } from '../_shared/markdown'
import { resolveToolMeta, type ToolsMap } from '../_shared/tool-call-brief'
import { UAiBubble } from '../ai-bubble'
import ReplyToolCard from './reply-tool.vue'
import type { TurnBlock } from './turn-model'

defineOptions({ name: 'UAiMessageListParts' })

const {
  blocks,
  isLastTurn = false,
  live = false,
  finalMsg,
  readonly = false,
  durationMs,
  processMode = false,
  tools,
  toolIcons,
  toolIconMatcher,
  rendererProps
} = defineProps<{
  blocks: TurnBlock[]
  isLastTurn?: boolean
  live?: boolean
  finalMsg?: ChatAssistantMessage
  readonly?: boolean
  durationMs?: number
  processMode?: boolean
  tools?: ToolsMap
  toolIcons?: Record<string, Component>
  toolIconMatcher?: (name: string) => Component | undefined
  rendererProps?: AiMarkdownOptions
}>()

const emit = defineEmits<{
  (e: 'respond', toolCallId: string, approved: boolean): void
  (e: 'open-panel', toolCallId: string): void
  (e: 'regenerate', messageId?: string): void
  (e: 'preview-image', src: string, alt?: string): void
}>()

const cls = bem('ai-message-list')

type RenderUnit =
  | { key: string; kind: 'reply'; block: Extract<TurnBlock, { kind: 'reply' }> }
  | {
      key: string
      kind: 'bubble'
      message: ChatAssistantMessage
      blocks: TurnBlock[]
      hasInterleavedReply: boolean
      textContent: string
      lastTextIndex: number
    }

/**
 * 将同一消息内连续的文本与 reply 工具块合入同一个 UAiBubble（保证状态行与操作区只挂一次、
 * 复制涵盖完整正文）；纯 reply 块（无正文伴随）保持独立渲染。
 */
const renderUnits = computed<RenderUnit[]>(() => {
  const units: RenderUnit[] = []
  let i = 0
  while (i < blocks.length) {
    const first = blocks[i]!
    const run: TurnBlock[] = [first]
    i += 1
    while (i < blocks.length && blocks[i]!.message === first.message) {
      run.push(blocks[i]!)
      i += 1
    }

    const lastTextIndex = run.findLastIndex((b) => b.kind === 'text')
    if (lastTextIndex === -1) {
      for (const b of run) {
        if (b.kind === 'reply') units.push({ key: b.key, kind: 'reply', block: b })
      }
      continue
    }

    const textContent = run
      .filter((b): b is Extract<TurnBlock, { kind: 'text' }> => b.kind === 'text')
      .map((b) => b.part.text)
      .join('')

    units.push({
      key: run[0]!.key,
      kind: 'bubble',
      message: first.message,
      blocks: run,
      hasInterleavedReply: run.some((b) => b.kind === 'reply'),
      textContent,
      lastTextIndex
    })
  }
  return units
})

const lastFinalBubbleIndex = computed(() => {
  if (processMode || !finalMsg) return -1
  return renderUnits.value.findLastIndex((u) => u.kind === 'bubble' && u.message === finalMsg)
})

const isFinalBubble = (unit: Extract<RenderUnit, { kind: 'bubble' }>, idx: number) =>
  !processMode && idx === lastFinalBubbleIndex.value && unit.message === finalMsg

const isLastBubble = (unit: Extract<RenderUnit, { kind: 'bubble' }>, idx: number) =>
  Boolean(isLastTurn && !live && isFinalBubble(unit, idx))

const bubbleShowActions = (unit: Extract<RenderUnit, { kind: 'bubble' }>, idx: number) => {
  if (processMode || live) return false
  if (!isFinalBubble(unit, idx)) return false
  return undefined
}

const bubbleDurationMs = (unit: Extract<RenderUnit, { kind: 'bubble' }>, idx: number) => {
  if (live || !isFinalBubble(unit, idx)) return undefined
  return durationMs ?? unit.message.durationMs
}
</script>
