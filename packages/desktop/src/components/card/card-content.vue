<template>
  <div :class="cls?.e('content')">
    <slot> </slot>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { inject } from 'vue'

import { CardDIKey } from './di'

defineOptions({ name: 'UCardContent' })

const injected = inject(CardDIKey)
const { cls } = injected || {}

if (!injected) {
  console.warn('CardContent组件仅能在Card组件中使用')
}
</script>
