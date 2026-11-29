<template>
  <Progress v-bind="$attrs" bem-prefix="um-">
    <template v-if="$slots.default" #default="slotProps">
      <slot v-bind="slotProps || {}" />
    </template>
  </Progress>
</template>

<script lang="ts" setup>
import './style'
import Progress from '@veltra/ui-shared/progress/progress.vue'

defineOptions({ name: 'UProgress', inheritAttrs: false })
</script>
