<template>
  <component
    :is="ordered ? 'ol' : 'ul'"
    :start="ordered && start !== 1 ? start : undefined"
    :class="[
      cls.e('list'),
      bem.is('ordered', ordered),
      bem.is('tight', tight),
      cls.em('list', `d${Math.min(depth, 2)}`)
    ]"
    :data-depth="depth"
  >
    <slot />
  </component>
</template>

<script lang="ts">
import type { InjectionKey } from 'vue'

const ListDepthKey: InjectionKey<number> = Symbol('AiMdListDepth')
</script>

<script lang="ts" setup>
import { bem } from '@veltra/utils'
import { inject, provide } from 'vue'

defineOptions({ name: 'AiMdList' })

const {
  ordered = false,
  start = 1,
  tight = false
} = defineProps<{ ordered?: boolean; start?: number; tight?: boolean }>()

const cls = bem('ai-md')
const depth = inject(ListDepthKey, 0)
provide(ListDepthKey, depth + 1)
</script>
