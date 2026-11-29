<template>
  <Collapse v-bind="$attrs" bem-prefix="u-">
    <slot />
  </Collapse>
</template>

<script lang="ts" setup>
import './style'
import Collapse from '@veltra/ui-shared/collapse/collapse.vue'

defineOptions({ name: 'UCollapse', inheritAttrs: false })
</script>
