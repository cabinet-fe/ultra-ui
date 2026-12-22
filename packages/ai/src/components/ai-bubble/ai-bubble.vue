<template>
  <div :class="[cls.b, cls.m(message.role), bem.is('editing', editing)]">
    <template v-if="message.role === 'user'">
      <div v-if="editing" :class="cls.e('editor')">
        <textarea
          ref="editInputRef"
          v-model="editDraft"
          :class="cls.e('edit-input')"
          rows="3"
          @keydown="onEditKeydown"
        />
        <div :class="cls.e('edit-actions')">
          <UButton size="small" text @click="cancelEdit">取消</UButton>
          <UButton size="small" type="primary" :disabled="!canSubmitEdit" @click="submitEdit">
            重发
          </UButton>
        </div>
      </div>
      <div v-else :class="cls.e('user-row')">
        <button
          v-if="editable"
          type="button"
          :class="cls.e('edit-btn')"
          title="编辑"
          aria-label="编辑"
          @click="startEdit"
        >
          <UIcon><EditPen /></UIcon>
        </button>
        <div :class="cls.e('bubble')">
          <UAiAttachments
            v-if="message.attachments?.length"
            :class="cls.e('attachments')"
            :items="message.attachments"
            size="default"
            @preview="handlePreview"
          />
          <div v-if="message.content" :class="cls.e('text')">{{ message.content }}</div>
        </div>
      </div>
    </template>

    <!-- assistant 消息：正文 / 状态 / 操作 -->
    <template v-else>
      <slot :message="message" :content="renderedContent" :streaming="isStreaming">
        <AiMarkdown
          v-if="renderedContent || isStreaming"
          :content="renderedContent"
          :final="!isStreaming"
          :options="resolvedRendererProps"
          @preview-image="emitPreview"
        />
      </slot>

      <div
        v-if="message.status === 'error'"
        :class="[cls.e('status'), bem.is('error')]"
        role="alert"
      >
        {{ message.error || '生成出错' }}
      </div>
      <div v-else-if="message.status === 'aborted'" :class="cls.e('status')">已停止生成</div>

      <div
        v-if="actionsVisible"
        :class="[cls.e('actions'), bem.is('hover-only', actionsHoverOnly)]"
      >
        <slot
          name="actions"
          :message="message"
          :duration-ms="resolvedDurationMs"
          :copied="copied"
          :can-copy="canCopy"
          :copy="handleCopy"
          :regenerate="handleRegenerate"
        >
          <span v-if="resolvedDurationMs != null" :class="cls.e('duration')">
            用时 {{ formatDuration(resolvedDurationMs) }}
          </span>
          <button
            type="button"
            :class="[cls.e('action-btn'), bem.is('copied', copied)]"
            :disabled="!canCopy"
            :title="copied ? locale.copied : locale.copy"
            :aria-label="copied ? locale.copied : locale.copy"
            @click="handleCopy"
          >
            <UIcon>
              <CircleCheck v-if="copied" />
              <Copy v-else />
            </UIcon>
          </button>
          <button
            v-if="regenerateVisible"
            type="button"
            :class="cls.e('action-btn')"
            :title="locale.regenerate"
            :aria-label="locale.regenerate"
            @click="handleRegenerate"
          >
            <UIcon><Refresh /></UIcon>
          </button>
          <slot
            name="actions-append"
            :message="message"
            :copied="copied"
            :can-copy="canCopy"
            :copy="handleCopy"
            :regenerate="handleRegenerate"
          />
        </slot>
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { UButton, UIcon } from '@veltra/desktop'
import { CircleCheck, Copy, EditPen, Refresh } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, inject, nextTick, ref, useTemplateRef } from 'vue'

import { getMessageText } from '../../chat/message-helpers'
import type { ChatAttachment, ChatMessage } from '../../chat/types'
import type { AiBubbleEmits, AiBubbleProps } from '../../types'
import { AiChatDIKey, useAiLocale } from '../_shared/di'
import { formatDuration } from '../_shared/format-duration'
import { AiMarkdown } from '../_shared/markdown'
import { useCopyFeedback } from '../_shared/use-copy-feedback'
import { useStreamThrottle } from '../_shared/use-stream-throttle'
import { UAiAttachments } from '../ai-attachments'

defineOptions({ name: 'UAiBubble' })

const {
  message,
  content,
  isLast = false,
  showActions = undefined,
  showRegenerate = undefined,
  editable = false,
  durationMs,
  rendererProps
} = defineProps<AiBubbleProps>()

const emit = defineEmits<AiBubbleEmits>()

defineSlots<{
  default(scope: { message: ChatMessage; content: string; streaming: boolean }): unknown
  actions(scope: {
    message: ChatMessage
    durationMs?: number
    copied: boolean
    canCopy: boolean
    copy: () => void
    regenerate: () => void
  }): unknown
  'actions-append'(scope: {
    message: ChatMessage
    copied: boolean
    canCopy: boolean
    copy: () => void
    regenerate: () => void
  }): unknown
}>()

const cls = bem('ai-bubble')
const di = inject(AiChatDIKey, undefined)
const locale = useAiLocale()

const resolvedRendererProps = computed(() => rendererProps ?? di?.rendererProps?.value)

const isStreaming = computed(() => message.role === 'assistant' && message.status === 'streaming')

const isSettledAssistant = computed(
  () =>
    message.role === 'assistant' &&
    (message.status === 'done' || message.status === 'error' || message.status === 'aborted')
)

const rawText = computed(() => {
  if (message.role === 'user') return message.content
  return content ?? getMessageText(message)
})

const renderedContent = useStreamThrottle(
  () => rawText.value,
  () => isStreaming.value
)

const resolvedDurationMs = computed(() => {
  if (durationMs !== undefined) return durationMs
  return message.role === 'assistant' ? message.durationMs : undefined
})

const actionsVisible = computed(() => {
  if (showActions !== undefined) return showActions
  return isSettledAssistant.value
})

/** 末条或显式 showActions: true 时常显；历史条默认 hover / focus-within 平滑显现 */
const actionsHoverOnly = computed(() => showActions !== true && !isLast)

/** 重新生成仅末条默认展示；显式传入 showRegenerate 时以显式为准 */
const regenerateVisible = computed(() => showRegenerate ?? isLast)

const canCopy = computed(() => Boolean(rawText.value.trim()))

const { copied, copy } = useCopyFeedback()

const handleCopy = async () => {
  const text = rawText.value.trim()
  if (!text) return
  const ok = await copy(text)
  if (ok) emit('copy', text)
}

const handleRegenerate = () => {
  emit('regenerate')
}

const emitPreview = (src: string, alt?: string) => {
  emit('preview-image', src, alt)
}

const handlePreview = (att: ChatAttachment) => {
  emitPreview(att.previewUrl || att.dataUrl, att.name)
}

const editing = ref(false)
const editDraft = ref('')
const editInputRef = useTemplateRef<HTMLTextAreaElement>('editInputRef')

const canSubmitEdit = computed(() => {
  if (message.role !== 'user') return false
  return Boolean(editDraft.value.trim() || message.attachments?.length)
})

const startEdit = async () => {
  if (message.role !== 'user') return
  editDraft.value = message.content
  editing.value = true
  await nextTick()
  editInputRef.value?.focus()
}

const cancelEdit = () => {
  editing.value = false
}

const submitEdit = () => {
  if (message.role !== 'user' || !canSubmitEdit.value) return
  const next = editDraft.value.trim()
  editing.value = false
  emit('edit', next, message.attachments)
}

const onEditKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    e.preventDefault()
    cancelEdit()
    return
  }
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.isComposing) {
    e.preventDefault()
    submitEdit()
  }
}
</script>
