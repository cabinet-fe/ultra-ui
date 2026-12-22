<template>
  <div :class="cls.e('reply-tool')">
    <!-- 自定义渲染：meta.render / 关联 session 提问 / tool-<name> 插槽；均未提供时兜底标准工具卡片 -->
    <component
      :is="resolvedTool.render"
      v-if="resolvedTool?.render"
      :tool-call="toolCall"
      :args="parsedArgs"
      :result="parsedResult"
    />
    <AskQuestionRender
      v-else-if="isLinkedQuestion"
      :tool-call="toolCall"
      :args="parsedArgs"
      :result="parsedResult"
    />
    <component :is="slotBody" v-else-if="slotBody" />
    <UAiToolCall
      v-else
      :tool-call="toolCall"
      :tool="resolvedTool"
      :tool-icons="toolIcons"
      :tool-icon-matcher="toolIconMatcher"
      @respond="(approved) => emit('respond', approved)"
      @open-panel="(id) => emit('open-panel', id)"
    />
  </div>
</template>

<script lang="ts" setup>
import './style'
import { bem } from '@veltra/utils'
import { computed, defineAsyncComponent, inject, type Component } from 'vue'

import type { ChatTool, ChatToolCall, ChatToolMeta } from '../../chat/types'
import { AiChatDIKey } from '../_shared/di'
import { useToolCallBrief } from '../_shared/tool-call-brief'
import { UAiToolCall } from '../ai-tool-call'

defineOptions({ name: 'UAiMessageListReplyTool' })

const AskQuestionRender = defineAsyncComponent(
  () => import('../ai-question-card/ask-question-render.vue')
)

const { toolCall, tool, toolIcons, toolIconMatcher } = defineProps<{
  toolCall: ChatToolCall
  tool?: ChatTool | ChatToolMeta
  toolIcons?: Record<string, Component>
  toolIconMatcher?: (name: string) => Component | undefined
}>()

const emit = defineEmits<{
  (e: 'respond', approved: boolean): void
  (e: 'open-panel', toolCallId: string): void
}>()

const cls = bem('ai-message-list')
const di = inject(AiChatDIKey, undefined)

const {
  tool: resolvedTool,
  parsedArgs,
  parsedResult
} = useToolCallBrief(() => toolCall, {
  tool: () => tool,
  toolIcons: () => toolIcons,
  toolIconMatcher: () => toolIconMatcher
})

const isLinkedQuestion = computed(() => Boolean(di?.questionCalls?.value?.[toolCall.id]))

/** 使用方通过 tool-<name> 插槽自定义展示（全状态优先渲染，透传强类型参数与结果） */
const slotBody = computed(() => {
  const slot = di?.slots?.[`tool-${toolCall.name}`]
  return slot
    ? () => slot({ toolCall, args: parsedArgs.value, result: parsedResult.value })
    : undefined
})
</script>
