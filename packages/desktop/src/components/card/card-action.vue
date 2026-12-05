<template>
  <div :class="classList">
    <slot> </slot>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { bem } from '@veltra/utils'
import { computed, inject } from 'vue'

import type { CardActionProps } from '../../types'
import { CardDIKey } from './di'

defineOptions({ name: 'UCardAction' })

const props = defineProps<CardActionProps>()

const injected = inject(CardDIKey)
const { cls } = injected || {}

const classList = computed(() => {
  const ret: string[] = []
  if (cls) {
    ret.push(cls.e('action'), bem.is('align-right', props.alignRight))
  }

  return ret
})

if (!injected) {
  console.warn('CardAction组件仅能在Card组件中使用')
}
</script>
