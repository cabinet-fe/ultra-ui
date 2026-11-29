<template>
  <Loading v-bind="$attrs" bem-prefix="um-" />
</template>

<script lang="ts" setup>
import './style'
import Loading from '@veltra/ui-shared/loading/loading.vue'

defineOptions({ name: 'ULoading', inheritAttrs: false })
</script>
