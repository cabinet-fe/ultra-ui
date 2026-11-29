<template>
  <ul :class="cls.b">
    <slot />
  </ul>
</template>

<script lang="ts" setup>
import { makeBEM } from '@veltra/utils'

import type { TimelineBaseProps } from './types'

const { bemPrefix } = defineProps<{ bemPrefix: 'u-' | 'um-' } & TimelineBaseProps>()

const bem = makeBEM(bemPrefix)
const cls = bem('timeline')
</script>
