<template>
  <transition name="fade" appear>
    <div :class="className" :style="{ zIndex: zIndex() }">
      <div :class="cls.e('loader')"></div>
    </div>
  </transition>
</template>

<script lang="ts" setup>
import { useFallbackProps } from '@veltra/compositions'
import { makeBEM, zIndex, type ComponentSize } from '@veltra/utils'
import { computed } from 'vue'

import type { LoadingBaseProps } from './types'

const props = defineProps<{ bemPrefix: 'u-' | 'um-' } & LoadingBaseProps>()

const { size } = useFallbackProps([props], { size: 'default' as ComponentSize })

const bem = makeBEM(props.bemPrefix)
const cls = bem('loading')
const type = computed(() => props.type ?? 'dual-ring')

const className = computed(() => [cls.b, cls.m(size.value), cls.e(type.value)])
</script>
