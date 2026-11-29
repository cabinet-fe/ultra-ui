<template>
  <Switch v-bind="$attrs" bem-prefix="u-" />
</template>

<script lang="ts" setup>
import './style'
import Switch from '@veltra/ui-shared/switch/switch.vue'

defineOptions({ name: 'USwitch', inheritAttrs: false })
</script>
