<template>
  <Icon v-bind="$attrs" bem-prefix="um-">
    <slot />
  </Icon>
</template>

<script lang="ts" setup>
import './style'
import Icon from '@veltra/ui-shared/icon/icon.vue'

defineOptions({ name: 'UIcon', inheritAttrs: false })
</script>
