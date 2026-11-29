<template>
  <Divider v-bind="$attrs" bem-prefix="um-">
    <template v-if="$slots.default" #default>
      <slot />
    </template>
  </Divider>
</template>

<script lang="ts" setup>
import './style'
import Divider from '@veltra/ui-shared/divider/divider.vue'

defineOptions({ name: 'UDivider', inheritAttrs: false })
</script>
