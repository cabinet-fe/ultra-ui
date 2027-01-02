<template>
  <div :class="classList" :style="style">
    <slot />
  </div>
</template>

<script lang="ts" setup>
import './style'
import { useFallbackProps } from '@veltra/compositions'
import { computed } from 'vue'

import { bem } from '../../shared/bem'
import type { SpaceProps } from '../../types/space'

defineOptions({ name: 'USpace' })

const props = defineProps<SpaceProps>()

const { size } = useFallbackProps([props], { size: 'default' as NonNullable<SpaceProps['size']> })

const cls = bem('space')

const classList = computed(() => [
  cls.b,
  cls.m(props.direction ?? 'horizontal'),
  typeof size.value === 'string' && cls.m(size.value),
  cls.m('align-' + (props.align ?? 'center')),
  bem.is('wrap', props.wrap)
])

/** 间距档走 token class；数字与二元组写内联 gap */
const style = computed(() => {
  const val = size.value
  if (typeof val === 'number') {
    return { gap: `${val}px` }
  }

  if (Array.isArray(val)) {
    const [horizontal, vertical] = val
    return { columnGap: `${horizontal}px`, rowGap: `${vertical}px` }
  }

  return undefined
})
</script>
