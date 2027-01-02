<template>
  <span :class="classList">
    <img v-if="src && !errored" :class="cls.e('image')" :src :alt @error="handleError" />
    <span v-else :class="cls.e('fallback')">
      <slot />
    </span>
  </span>
</template>

<script lang="ts" setup>
import './style'
import { useFallbackProps } from '@veltra/compositions'
import type { ComponentSize } from '@veltra/utils'
import { computed, shallowRef, watch } from 'vue'

import { bem } from '../../shared/bem'
import type { AvatarEmits, AvatarProps } from '../../types/avatar'

defineOptions({ name: 'UAvatar' })

const props = defineProps<AvatarProps>()

const emit = defineEmits<AvatarEmits>()

const cls = bem('avatar')

const { size } = useFallbackProps([props], { size: 'default' as ComponentSize })

const errored = shallowRef(false)

// 切换 src 时重置错误态，让新地址的图片重新尝试加载
watch(
  () => props.src,
  () => {
    errored.value = false
  }
)

const classList = computed(() => [
  cls.b,
  cls.m(size.value),
  bem.is('round', props.shape === 'round')
])

function handleError(ev: Event) {
  errored.value = true
  emit('error', ev)
}
</script>
