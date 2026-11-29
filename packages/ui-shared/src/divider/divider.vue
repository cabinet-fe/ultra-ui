<template>
  <div :class="className" role="separator" :aria-orientation="direction">
    <span v-if="slots.default" :class="cls.e('text')">
      <slot />
    </span>
  </div>
</template>

<script lang="ts" setup>
import { makeBEM } from '@veltra/utils'
import { computed, useSlots } from 'vue'

import type { DividerBaseProps } from './types'

const {
  bemPrefix,
  direction = 'horizontal',
  dashed = false,
  align = 'center'
} = defineProps<{ bemPrefix: 'u-' | 'um-' } & DividerBaseProps>()

const slots = useSlots()
const bem = makeBEM(bemPrefix)
const cls = bem('divider')

const className = computed(() => [
  cls.b,
  cls.m(direction),
  bem.is('dashed', dashed),
  bem.is('with-text', !!slots.default),
  slots.default && cls.m(align)
])
</script>
