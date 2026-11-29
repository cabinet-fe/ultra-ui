<template>
  <Timeline v-bind="$attrs" bem-prefix="um-">
    <slot />
  </Timeline>
</template>

<script lang="ts" setup>
import './style'
import Timeline from '@veltra/ui-shared/timeline/timeline.vue'

defineOptions({ name: 'UTimeline', inheritAttrs: false })
</script>
