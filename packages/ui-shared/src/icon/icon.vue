<template>
  <i :class="cls.b" :style="style">
    <slot></slot>
  </i>
</template>

<script lang="ts" setup>
import { makeBEM, withUnit } from '@veltra/utils'
import { type CSSProperties, computed } from 'vue'

import type { IconBaseProps } from './types'

interface Props extends IconBaseProps {
  bemPrefix: 'u-' | 'um-'
}

const props = defineProps<Props>()

const bem = makeBEM(props.bemPrefix)
const cls = bem('icon')

const style = computed<CSSProperties>(() => {
  return { fontSize: withUnit(props.size, 'px') }
})
</script>
