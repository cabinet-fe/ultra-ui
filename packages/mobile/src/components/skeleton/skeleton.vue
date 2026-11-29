<template>
  <Skeleton v-bind="$attrs" bem-prefix="um-">
    <slot />
  </Skeleton>
</template>

<script lang="ts" setup>
import './style'
import Skeleton from '@veltra/ui-shared/skeleton/skeleton.vue'

defineOptions({ name: 'USkeleton', inheritAttrs: false })
</script>
