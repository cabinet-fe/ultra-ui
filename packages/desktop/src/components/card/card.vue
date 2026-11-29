<template>
  <div :class="root.classList" :style="root.style">
    <slot />
  </div>
</template>

<script lang="ts" setup>
import './style'
import { useFormFallbackProps } from '@veltra/compositions'
import { resolveCardRoot } from '@veltra/ui-shared/card/root.ts'
import { bem } from '@veltra/utils'
import { computed, provide } from 'vue'

import type { CardProps } from '../../types'
import { CardDIKey } from './di'

defineOptions({ name: 'UCard' })

const props = defineProps<CardProps>()

const cls = bem('card')

const { size } = useFormFallbackProps([props], { size: 'default' })

const root = computed(() =>
  resolveCardRoot(cls, bem.is, { size: size.value, integrate: props.integrate, width: props.width })
)

provide(CardDIKey, { cls, cardProps: props })
</script>
