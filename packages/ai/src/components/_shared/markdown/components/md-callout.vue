<template>
  <div :class="[cls.e('container'), cls.em('container', name)]">
    <div :class="cls.e('container-title')">
      <component :is="icon" :class="cls.e('container-icon')" />
      <span>{{ displayTitle }}</span>
    </div>
    <div :class="cls.e('container-body')">
      <slot />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { CircleClose, InfoFilled, Tips, WarningFilled } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import { computed, type Component } from 'vue'

defineOptions({ name: 'AiMdCallout' })

const DEFAULT_TITLES: Record<string, string> = {
  note: '说明',
  info: '信息',
  tip: '提示',
  warning: '注意',
  caution: '谨慎',
  danger: '危险',
  error: '错误'
}

const CALLOUT_ICONS: Record<string, Component> = {
  note: InfoFilled,
  info: InfoFilled,
  tip: Tips,
  warning: WarningFilled,
  caution: WarningFilled,
  danger: CircleClose,
  error: CircleClose
}

const { name, title = null } = defineProps<{ name: string; title?: string | null }>()

const cls = bem('ai-md')

const displayTitle = computed(() => title || DEFAULT_TITLES[name] || name.toUpperCase())
const icon = computed(() => CALLOUT_ICONS[name] ?? InfoFilled)
</script>
