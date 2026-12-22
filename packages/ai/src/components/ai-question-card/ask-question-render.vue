<template>
  <UAiQuestionCard
    v-if="visible"
    :question-key="questionKey"
    :questions="questions"
    :answers="answers"
    :error="errorText"
    @submit="handleSubmit"
  />
</template>

<script lang="ts" setup>
import './style'
import { computed, inject } from 'vue'

import type { ChatQuestionInteraction, ChatToolCall } from '../../chat/types'
import {
  parseAskQuestionAnswers,
  parseAskQuestionItems,
  type AskQuestionAnswer,
  type AskQuestionArgs,
  type AskQuestionItem,
  type AskQuestionResult
} from '../../tools'
import { AiChatDIKey } from '../_shared/di'
import UAiQuestionCard from './ai-question-card.vue'

defineOptions({ name: 'UAiAskQuestionRender' })

const { toolCall, args, result } = defineProps<{
  toolCall: ChatToolCall
  args?: AskQuestionArgs
  result?: AskQuestionResult
}>()

const di = inject(AiChatDIKey, undefined)

const pendingQuestion = computed<ChatQuestionInteraction | undefined>(() =>
  di?.pendingInteractions?.value.find(
    (item): item is ChatQuestionInteraction =>
      item.kind === 'question' &&
      (item.callId === toolCall.id || item.payload.callId === toolCall.id)
  )
)

const resolvedEntry = computed(() => {
  const map = di?.resolvedInteractions?.value
  if (!map) return undefined
  return map[toolCall.id] ?? (pendingQuestion.value ? map[pendingQuestion.value.id] : undefined)
})

const questions = computed<AskQuestionItem[]>(() => {
  const fromPending = pendingQuestion.value?.payload.questions
  if (fromPending?.length) return fromPending
  const fromLinked = di?.questionCalls?.value?.[toolCall.id]
  if (fromLinked?.length) return fromLinked
  if (Array.isArray(args?.questions) && args.questions.length) return args.questions
  return parseAskQuestionItems(toolCall)
})

const answers = computed<AskQuestionAnswer[] | undefined>(() => {
  if (Array.isArray(result?.answers)) return result.answers
  const parsed = parseAskQuestionAnswers(toolCall)
  if (parsed) return parsed
  const entry = resolvedEntry.value
  if (entry?.ok && Array.isArray(entry.value)) {
    return entry.value as AskQuestionAnswer[]
  }
  return undefined
})

const errorText = computed<string | undefined>(() => {
  if (answers.value != null) return undefined
  if (toolCall.error) return toolCall.error
  if (toolCall.status === 'rejected') return '已取消'
  if (toolCall.status === 'error') return '提问已中止'
  if (resolvedEntry.value && !resolvedEntry.value.ok) return '已取消'
  return undefined
})

const isSettled = computed(() => answers.value != null || Boolean(errorText.value))

/** 若已由底部停靠区承接且尚未落定，则流内不重复渲染交互表单 */
const hiddenByDock = computed(
  () =>
    Boolean(di?.dockInteractions && di?.dockedInteractionCallIds?.value.has(toolCall.id)) &&
    !isSettled.value
)

const visible = computed(
  () =>
    !hiddenByDock.value &&
    (isSettled.value || Boolean(pendingQuestion.value) || questions.value.length > 0)
)

const questionKey = computed(() => pendingQuestion.value?.id ?? toolCall.id)

const handleSubmit = (submittedAnswers: AskQuestionAnswer[]) => {
  const pending = pendingQuestion.value
  if (!pending) return
  di?.respondInteraction?.(pending.id, true, submittedAnswers)
}
</script>
