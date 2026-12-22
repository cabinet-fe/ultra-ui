<template>
  <div
    :class="[cls.b, bem.is('disabled', disabled), bem.is('dragging', dragging)]"
    @dragenter="handleDragEnter"
    @dragover="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop"
  >
    <div v-if="dragging" :class="cls.e('drop-overlay')" aria-hidden="true">
      {{ locale.dropToUpload }}
    </div>

    <slot name="header" />

    <slot
      v-if="currentAttachments.length || slots.attachments"
      name="attachments"
      :attachments="currentAttachments"
      :remove="removeAttachment"
      :preview="handlePreview"
    >
      <div :class="cls.e('attachments')">
        <UAiAttachments
          :items="currentAttachments"
          :removable="!disabled"
          size="compact"
          @remove="removeAttachment"
          @preview="handlePreview"
        />
      </div>
    </slot>

    <textarea
      ref="textareaRef"
      v-model="text"
      :class="cls.e('input')"
      :style="inputStyle"
      :placeholder="placeholderText"
      :aria-label="placeholderText"
      :disabled
      rows="1"
      @compositionstart="isComposing = true"
      @compositionend="isComposing = false"
      @keydown="handleKeydown"
      @input="autoResize"
      @paste="handlePaste"
    />

    <div :class="cls.e('toolbar')">
      <slot
        name="toolbar"
        :add-attachments="addAttachments"
        :add-files="addFiles"
        :running="running"
        :disabled="disabled"
        :has-content="hasContent"
        :show-stop="showStop"
        :send="send"
        :abort="handleAbort"
      >
        <div :class="cls.e('toolbar-left')">
          <slot
            name="toolbar-left"
            :add-attachments="addAttachments"
            :add-files="addFiles"
            :disabled="disabled"
          />
        </div>

        <div :class="cls.e('toolbar-right')">
          <slot name="toolbar-right" :disabled="disabled" />

          <slot
            name="action"
            :running="running"
            :disabled="disabled"
            :has-content="hasContent"
            :show-stop="showStop"
            :send="send"
            :abort="handleAbort"
          >
            <UButton
              v-if="showStop"
              key="stop"
              size="small"
              type="danger"
              circle
              :disabled
              :title="locale.stop"
              :aria-label="locale.stop"
              @click="handleAbort"
            >
              <span :class="cls.e('stop')" />
            </UButton>
            <UButton
              v-else
              key="send"
              size="small"
              type="primary"
              circle
              :disabled="disabled || !hasContent"
              :icon="Up"
              :title="sendButtonLabel"
              :aria-label="sendButtonLabel"
              @click="send"
            />
          </slot>
        </div>
      </slot>
    </div>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { UButton } from '@veltra/desktop'
import { Up } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'

import type { ChatAttachment } from '../../chat/types'
import type { _AiComposerExposed, AiComposerProps } from '../../types'
import { isImageAttachment, readFilesWithReport } from '../_shared/attachment'
import { useAiLocale } from '../_shared/di'
import { UAiAttachments } from '../ai-attachments'

defineOptions({ name: 'UAiComposer' })

const {
  running = false,
  placeholder,
  runningPlaceholder,
  disabled = false,
  maxAttachmentSize,
  resolveAttachment,
  allowPasteImage = true,
  droppable = true,
  enterBehavior = 'enter',
  maxHeight = 160
} = defineProps<Omit<AiComposerProps, 'modelValue' | 'attachments'>>()

const text = defineModel<string>({ default: '' })
const currentAttachments = defineModel<ChatAttachment[]>('attachments', { default: () => [] })

const emit = defineEmits<{
  send: [content: string, attachments: ChatAttachment[]]
  abort: []
  'preview-image': [src: string, alt?: string]
  'attachment-error': [error: Error, file: File]
}>()

const slots = defineSlots<{
  header?: () => unknown
  attachments?: (scope: {
    attachments: ChatAttachment[]
    remove: (index: number) => void
    preview: (att: ChatAttachment) => void
  }) => unknown
  toolbar?: (scope: {
    addAttachments: (items: ChatAttachment[]) => void
    addFiles: (files: File[]) => Promise<void>
    running: boolean
    disabled: boolean
    hasContent: boolean
    showStop: boolean
    send: () => void
    abort: () => void
  }) => unknown
  'toolbar-left'?: (scope: {
    addAttachments: (items: ChatAttachment[]) => void
    addFiles: (files: File[]) => Promise<void>
    disabled: boolean
  }) => unknown
  'toolbar-right'?: (scope: { disabled: boolean }) => unknown
  action?: (scope: {
    running: boolean
    disabled: boolean
    hasContent: boolean
    showStop: boolean
    send: () => void
    abort: () => void
  }) => unknown
}>()

const cls = bem('ai-composer')
const locale = useAiLocale()
const textareaRef = useTemplateRef<HTMLTextAreaElement>('textareaRef')

const isComposing = ref(false)
const dragging = ref(false)
let dragDepth = 0
let attachmentGen = 0

const supportsFieldSizing =
  typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
    ? CSS.supports('field-sizing', 'content')
    : false

const inputStyle = computed(() => ({ '--u-ai-composer-max-height': `${maxHeight}px` }))

const placeholderText = computed(() => {
  if (running) {
    return runningPlaceholder ?? '会话进行中，发送的消息将进入待发送队列'
  }
  return placeholder ?? locale.value.inputPlaceholder
})

const sendButtonLabel = computed(() => (running ? '加入待发送队列' : locale.value.send))

const hasContent = computed(() => Boolean(text.value.trim()) || currentAttachments.value.length > 0)

/** 生成中且输入为空时显示停止；有内容则显示发送（入队） */
const showStop = computed(() => running && !hasContent.value)

const autoResize = () => {
  if (supportsFieldSizing) return
  const el = textareaRef.value
  if (!el) return
  el.style.height = 'auto'
  const nextHeight = Math.min(el.scrollHeight, maxHeight)
  el.style.height = `${nextHeight}px`
  el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden'
}

watch([text, placeholderText, () => maxHeight], () => {
  if (!supportsFieldSizing) void nextTick(autoResize)
})

watch(
  () => disabled,
  (isDisabled) => {
    if (isDisabled) {
      attachmentGen += 1
      dragDepth = 0
      dragging.value = false
    }
  }
)

watch(
  () => droppable,
  (canDrop) => {
    if (!canDrop) {
      dragDepth = 0
      dragging.value = false
    }
  }
)

watch(
  () => currentAttachments.value.length,
  (nextLen, prevLen) => {
    if (nextLen === 0 && prevLen > 0) {
      attachmentGen += 1
    }
  }
)

onMounted(() => {
  if (text.value) autoResize()
})

const handleSend = () => {
  if (disabled || !hasContent.value) return
  const content = text.value.trim()
  const outAttachments = [...currentAttachments.value]
  attachmentGen += 1
  text.value = ''
  currentAttachments.value = []
  if (!supportsFieldSizing) void nextTick(autoResize)
  emit('send', content, outAttachments)
}

const send = () => handleSend()

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key !== 'Enter') return
  if (isComposing.value || e.isComposing) return
  if (disabled) return

  const shouldSend =
    enterBehavior === 'mod-enter'
      ? (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey
      : !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey

  if (!shouldSend) return
  e.preventDefault()
  handleSend()
}

const handleAbort = () => {
  if (disabled) return
  emit('abort')
}

const removeAttachment = (index: number) => {
  if (disabled) return
  const list = currentAttachments.value
  if (index < 0 || index >= list.length) return
  currentAttachments.value = list.filter((_, i) => i !== index)
}

const addAttachments = (items: ChatAttachment[]) => {
  if (disabled || !items.length) return
  currentAttachments.value = [...currentAttachments.value, ...items]
}

const addFiles = async (files: File[]) => {
  if (disabled || !files.length) return
  const gen = attachmentGen
  const { accepted, rejected } = await readFilesWithReport(
    files,
    maxAttachmentSize,
    resolveAttachment
  )
  if (gen !== attachmentGen || disabled) return
  for (const item of rejected) {
    emit('attachment-error', new Error(item.message), item.file)
  }
  if (accepted.length) addAttachments(accepted)
}

/** 从剪贴板提取图片及任意文件 */
const handlePaste = (e: ClipboardEvent) => {
  if (disabled) return
  const clipboard = e.clipboardData
  if (!clipboard) return

  const rawFiles: File[] = []
  if (clipboard.items?.length) {
    for (const item of Array.from(clipboard.items)) {
      if (item.kind === 'file') {
        const file = item.getAsFile()
        if (file) rawFiles.push(file)
      }
    }
  }
  if (!rawFiles.length && clipboard.files?.length) {
    rawFiles.push(...Array.from(clipboard.files))
  }

  const files = allowPasteImage
    ? rawFiles
    : rawFiles.filter((file) => !isImageAttachment({ name: file.name, mimeType: file.type }))

  if (!files.length) return
  if (!clipboard.getData('text/plain')) {
    e.preventDefault()
  }

  const normalized = files.map((file, index) => {
    if (file.name) return file
    const ext = file.type.split('/')[1]?.replace('+xml', '') || 'png'
    return new File([file], `image-${Date.now()}-${index}.${ext}`, {
      type: file.type || 'image/png'
    })
  })
  void addFiles(normalized)
}

const hasFilesInDrag = (e: DragEvent): boolean => {
  const dt = e.dataTransfer
  if (!dt) return false
  if (dt.types?.length && Array.from(dt.types).includes('Files')) return true
  return (dt.files?.length ?? 0) > 0
}

const handleDragEnter = (e: DragEvent) => {
  if (!droppable || disabled || !hasFilesInDrag(e)) return
  e.preventDefault()
  dragDepth += 1
  dragging.value = true
}

const handleDragOver = (e: DragEvent) => {
  if (!droppable || disabled || !hasFilesInDrag(e)) return
  e.preventDefault()
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
  dragging.value = true
}

const handleDragLeave = () => {
  if (!dragging.value) return
  dragDepth = Math.max(0, dragDepth - 1)
  if (dragDepth === 0) dragging.value = false
}

const handleDrop = (e: DragEvent) => {
  dragDepth = 0
  dragging.value = false
  if (!droppable || disabled) return
  const files = Array.from(e.dataTransfer?.files ?? [])
  if (!files.length) return
  e.preventDefault()
  void addFiles(files)
}

const handlePreview = (att: ChatAttachment) => {
  emit('preview-image', att.dataUrl, att.name)
}

/** 设置输入框内容并自适应高度与聚焦（队列编辑场景） */
const setContent = (content: string) => {
  text.value = content
  void nextTick(() => {
    autoResize()
    textareaRef.value?.focus()
  })
}

const getContent = () => text.value

const focus = () => textareaRef.value?.focus()

defineExpose<_AiComposerExposed>({ setContent, getContent, focus, addAttachments, addFiles })
</script>
