<template>
  <Loading v-bind="$attrs" bem-prefix="u-" />
</template>

<script lang="ts" setup>
import './style'
import Loading from '@veltra/ui-shared/loading/loading.vue'

defineOptions({ name: 'ULoading', inheritAttrs: false })
</script>
