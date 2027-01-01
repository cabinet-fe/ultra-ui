<template>
  <u-tag v-for="(label, index) of visibleLabels" :key="index" :size="size">
    {{ label }}
  </u-tag>

  <u-tip v-if="hiddenCount > 0" :class="cls.b" trigger="hover" direction="top" :show-delay="100">
    <u-tag :class="cls.e('more')" :size="size">+{{ hiddenCount }}</u-tag>

    <template #content>
      <div :class="cls.e('content')">
        <u-tag v-for="(label, index) of labels" :key="index" :size="size">
          {{ label }}
        </u-tag>
      </div>
    </template>
  </u-tip>
</template>

<script lang="ts" setup>
import './style'
import { bem } from '@veltra/utils'
import { computed } from 'vue'

import type { ComponentSize } from '../../../types'
import { UTag } from '../../tag'
import { UTip } from '../../tip'

defineOptions({ name: 'UReadonlyTags' })

const props = defineProps<{
  labels: string[]
  /** 最多展示的标签数，未设置时全部展示 */
  limit?: number
  size?: ComponentSize
}>()

const cls = bem('readonly-tags')

const visibleLabels = computed(() => {
  const { labels, limit } = props
  if (limit === undefined) return labels
  return labels.slice(0, Math.max(limit, 0))
})

const hiddenCount = computed(() => props.labels.length - visibleLabels.value.length)
</script>
