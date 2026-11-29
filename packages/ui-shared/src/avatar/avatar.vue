<template>
  <span :class="[cls.b, cls.m(size ?? 'default'), bem.is('round', shape === 'round')]">
    <img v-if="src && !errored" :class="cls.e('image')" :src :alt @error="handleError" />
    <span v-else :class="cls.e('fallback')">
      <slot />
    </span>
  </span>
</template>

<script lang="ts" setup>
import { makeBEM } from '@veltra/utils'
import { ref, watch } from 'vue'

import type { AvatarEmits, AvatarProps } from './types'

const { prefix, src, alt, shape, size } = defineProps<AvatarProps & { prefix: 'u-' | 'um-' }>()

const emit = defineEmits<AvatarEmits>()

const bem = makeBEM(prefix)
const cls = bem('avatar')

const errored = ref(false)

// 切换 src 时重置错误态，让新地址重新尝试加载
watch(
  () => src,
  () => {
    errored.value = false
  }
)

function handleError(ev: Event) {
  errored.value = true
  emit('error', ev)
}
</script>
