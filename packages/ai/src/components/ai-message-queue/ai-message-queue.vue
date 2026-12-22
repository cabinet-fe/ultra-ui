<template>
  <div v-if="queue.length" :class="cls.b">
    <div :class="cls.e('head')">待发送队列 · {{ queue.length }}</div>
    <div v-for="item in queue" :key="item.id" :class="cls.e('item')">
      <div :class="cls.e('body')">
        <span v-if="item.content" :class="cls.e('text')" :title="item.content">
          {{ item.content }}
        </span>
        <span
          v-if="item.attachments?.length"
          :class="cls.e('attachments')"
          :title="attachmentTitle(item.attachments)"
        >
          <UIcon :class="cls.e('attachments-icon')">
            <Attach />
          </UIcon>
          <span :class="cls.e('attachments-label')">
            {{ attachmentLabel(item.attachments) }}
          </span>
        </span>
      </div>

      <span v-if="!readonly" :class="cls.e('actions')">
        <button
          type="button"
          :class="[cls.e('action'), cls.em('action', 'primary')]"
          title="中断当前会话，立即执行该条"
          aria-label="立即开始"
          @click="emit('start-now', item.id)"
        >
          <UIcon><Send /></UIcon>立即开始
        </button>
        <button
          type="button"
          :class="[cls.e('action'), cls.em('action', 'icon')]"
          title="取回输入框编辑"
          aria-label="取回输入框编辑"
          @click="emit('edit', item.id)"
        >
          <UIcon><EditPen /></UIcon>
        </button>
        <button
          type="button"
          :class="[cls.e('action'), cls.em('action', 'icon')]"
          title="移出队列"
          aria-label="移出队列"
          @click="emit('remove', item.id)"
        >
          <UIcon><Close /></UIcon>
        </button>
      </span>
    </div>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { UIcon } from '@veltra/desktop'
import { Attach, Close, EditPen, Send } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'

import type { ChatAttachment } from '../../chat/types'
import type { AiMessageQueueEmits, AiMessageQueueProps } from '../../types'

defineOptions({ name: 'UAiMessageQueue' })

const { queue, readonly = false } = defineProps<AiMessageQueueProps>()

const emit = defineEmits<AiMessageQueueEmits>()

const cls = bem('ai-message-queue')

const attachmentLabel = (attachments: ChatAttachment[]): string => {
  const first = attachments[0]?.name ?? ''
  if (attachments.length === 1) return first ? `1 个附件 · ${first}` : '1 个附件'
  return first ? `${attachments.length} 个附件 · ${first}` : `${attachments.length} 个附件`
}

const attachmentTitle = (attachments: ChatAttachment[]): string =>
  attachments.map((att) => att.name).join('、')
</script>
