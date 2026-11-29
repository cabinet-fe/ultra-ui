<template>
  <TimelineItem v-bind="$attrs" bem-prefix="um-">
    <template v-if="$slots.dot" #dot>
      <slot name="dot" />
    </template>
    <slot />
  </TimelineItem>
</template>

<script lang="ts" setup>
import './style'
import TimelineItem from '@veltra/ui-shared/timeline/timeline-item.vue'

defineOptions({ name: 'UTimelineItem', inheritAttrs: false })
</script>
