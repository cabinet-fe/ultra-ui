<template>
  <div v-if="items.length" :class="cls.b">
    <div v-for="item in items" :key="item.id" :class="cls.e('card')">
      <slot
        :item="item"
        :loading="isLoading(item.id)"
        :approve="() => handleRespond(item.id, true)"
        :reject="() => handleRespond(item.id, false)"
      >
        <div :class="cls.e('title')">需要确认</div>
        <div v-if="item.payload.reason || item.payload.toolName" :class="cls.e('reason')">
          {{ item.payload.reason || item.payload.toolName }}
        </div>
        <div :class="cls.e('actions')">
          <slot
            name="actions"
            :item="item"
            :loading="isLoading(item.id)"
            :approve="() => handleRespond(item.id, true)"
            :reject="() => handleRespond(item.id, false)"
          >
            <UButton
              size="small"
              type="primary"
              :loading="isLoading(item.id)"
              :disabled="isLoading(item.id)"
              @click="handleRespond(item.id, true)"
            >
              {{ locale.approve }}
            </UButton>
            <UButton
              size="small"
              text
              :disabled="isLoading(item.id)"
              @click="handleRespond(item.id, false)"
            >
              {{ locale.reject }}
            </UButton>
          </slot>
        </div>
      </slot>
    </div>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { UButton } from '@veltra/desktop'
import { bem } from '@veltra/utils'
import { computed } from 'vue'

import type { ChatApprovalInteraction } from '../../chat/types'
import type { AiApprovalBannerEmits, AiApprovalBannerProps } from '../../types'
import { useAiLocale } from '../_shared/di'

defineOptions({ name: 'UAiApprovalBanner' })

const {
  interactions,
  approvals,
  loadingIds,
  filterUnlinked = true
} = defineProps<AiApprovalBannerProps>()

const emit = defineEmits<AiApprovalBannerEmits>()

defineSlots<{
  default?: (scope: {
    item: ChatApprovalInteraction
    loading: boolean
    approve: () => void
    reject: () => void
  }) => unknown
  actions?: (scope: {
    item: ChatApprovalInteraction
    loading: boolean
    approve: () => void
    reject: () => void
  }) => unknown
}>()

const cls = bem('ai-approval-banner')
const locale = useAiLocale()

const sourceList = computed(() => interactions ?? approvals ?? [])

/** 默认仅展示无 callId 的审批（有 callId 的走工具卡确认） */
const items = computed(() =>
  filterUnlinked
    ? sourceList.value.filter((item) => !item.callId && !item.payload.callId)
    : sourceList.value
)

const isLoading = (id: string): boolean => {
  if (!loadingIds) return false
  return loadingIds instanceof Set ? loadingIds.has(id) : loadingIds.includes(id)
}

const handleRespond = (id: string, approved: boolean) => {
  if (isLoading(id)) return
  emit('respond', id, approved)
}
</script>
