<template>
  <SharedAvatar v-bind="props" :size="size" prefix="u-" @error="emit('error', $event)">
    <slot />
  </SharedAvatar>
</template>

<script lang="ts" setup>
import './style'
import { useFallbackProps } from '@veltra/compositions'
import SharedAvatar from '@veltra/ui-shared/avatar/avatar.vue'

import type { AvatarEmits, AvatarProps, ComponentSize } from '../../types'

defineOptions({ name: 'UAvatar' })

const props = defineProps<AvatarProps>()
const emit = defineEmits<AvatarEmits>()
const { size } = useFallbackProps([props], { size: 'default' as ComponentSize })
</script>
