<template>
  <u-icon v-if="typeof icon !== 'string'">
    <component :is="icon" />
  </u-icon>

  <img :src="icon" v-else alt="icon" />
</template>

<script lang="ts" setup>
import './style'
import type { Component } from 'vue'

import { UIcon } from '../icon'

defineOptions({ name: 'UNavIcon' })

defineProps<{ icon: string | Component }>()
</script>
