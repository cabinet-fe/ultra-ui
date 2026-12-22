<template>
  <div v-if="renderedItems.length" :class="[cls.b, cls.m(size)]">
    <div
      v-for="entry in renderedItems"
      :key="entry.key"
      :class="[
        cls.e('item'),
        bem.is('image', entry.isImage),
        bem.is('file', !entry.isImage),
        bem.is('removable', removable)
      ]"
    >
      <slot
        name="item"
        :item="entry.item"
        :index="entry.index"
        :is-image="entry.isImage"
        :remove="() => emit('remove', entry.index, entry.item)"
        :preview="() => handlePreview(entry.item, entry.index)"
      >
        <img
          v-if="entry.isImage"
          :src="entry.item.dataUrl"
          :alt="entry.item.name"
          :title="entry.item.name"
          :class="cls.e('image')"
          role="button"
          tabindex="0"
          @click="handlePreview(entry.item, entry.index)"
          @keydown.enter.prevent="handlePreview(entry.item, entry.index)"
          @keydown.space.prevent="handlePreview(entry.item, entry.index)"
        />
        <template v-else>
          <span :class="cls.e('ext')">{{ getAttachmentExtBadge(entry.item) }}</span>
          <div :class="cls.e('meta')">
            <span :class="cls.e('name')" :title="entry.item.name">{{ entry.item.name }}</span>
            <span :class="cls.e('size')">{{ formatAttachmentSize(entry.item.size) }}</span>
          </div>
        </template>
        <button
          v-if="removable"
          type="button"
          :class="cls.e('remove')"
          :aria-label="`移除 ${entry.item.name}`"
          title="移除附件"
          @click.stop="emit('remove', entry.index, entry.item)"
        >
          <UIcon>
            <Close />
          </UIcon>
        </button>
      </slot>
    </div>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { UIcon } from '@veltra/desktop'
import { Close } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed } from 'vue'

import type { ChatAttachment } from '../../chat/types'
import type { AiAttachmentsEmits, AiAttachmentsProps } from '../../types'
import {
  formatAttachmentSize,
  getAttachmentExtBadge,
  isImageAttachment
} from '../_shared/attachment'

defineOptions({ name: 'UAiAttachments' })

const { items, removable = false, size = 'default' } = defineProps<AiAttachmentsProps>()

const emit = defineEmits<AiAttachmentsEmits>()

defineSlots<{
  item?: (scope: {
    item: ChatAttachment
    index: number
    isImage: boolean
    remove: () => void
    preview: () => void
  }) => unknown
}>()

const cls = bem('ai-attachments')

const renderedItems = computed(() =>
  items.map((item, index) => ({
    item,
    index,
    key: item.id ?? `${item.name}-${item.size}-${index}`,
    isImage: isImageAttachment(item)
  }))
)

const handlePreview = (att: ChatAttachment, index: number) => {
  emit('preview', att, index)
}
</script>
