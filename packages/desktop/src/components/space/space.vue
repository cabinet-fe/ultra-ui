<template>
  <div :class="className" :style="style">
    <slot />
  </div>
</template>

<script lang="ts" setup>
import './style'
import { useFallbackProps } from '@veltra/compositions'
import { bem } from '@veltra/utils'
import { computed } from 'vue'

import type { SpaceProps } from '../../types'

defineOptions({ name: 'USpace' })

const props = withDefaults(defineProps<SpaceProps>(), {
  direction: 'horizontal',
  align: 'center',
  wrap: false
})

const { size } = useFallbackProps([props], { size: 'default' as NonNullable<SpaceProps['size']> })

const cls = bem('space')

const className = computed(() => [
  cls.b,
  cls.m(props.direction),
  typeof size.value === 'string' && cls.m(size.value),
  cls.m('align-' + props.align),
  bem.is('wrap', props.wrap)
])

/** 间距档走 token class；数字与二元组写内联 gap */
const style = computed(() => {
  const s = size.value
  if (typeof s === 'number') {
    return { gap: `${s}px` }
  }

  if (Array.isArray(s)) {
    const [horizontal, vertical] = s
    return { columnGap: `${horizontal}px`, rowGap: `${vertical}px` }
  }

  return undefined
})
</script>
