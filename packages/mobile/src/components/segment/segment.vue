<template>
  <Segment v-bind="$attrs" bem-prefix="um-">
    <template v-if="$slots.item" #item="scope">
      <slot name="item" v-bind="scope" />
    </template>
  </Segment>
</template>

<script lang="ts" setup>
import './style'
import Segment from '@veltra/ui-shared/segment/segment.vue'

defineOptions({ name: 'USegment', inheritAttrs: false })
</script>
