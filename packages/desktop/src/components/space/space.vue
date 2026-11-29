<template>
  <Space v-bind="$attrs" bem-prefix="u-">
    <slot />
  </Space>
</template>

<script lang="ts" setup>
import './style'
import Space from '@veltra/ui-shared/space/space.vue'

defineOptions({ name: 'USpace', inheritAttrs: false })
</script>
