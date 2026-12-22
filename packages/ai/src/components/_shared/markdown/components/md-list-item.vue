<template>
  <li v-if="checked === null" :class="cls.e('list-item')">
    <slot />
  </li>
  <li v-else :class="[cls.e('list-item'), bem.is('task'), bem.is('checked', !!checked)]">
    <span :class="cls.e('task-box')" role="checkbox" :aria-checked="checked" aria-disabled="true">
      <Check v-if="checked" :class="cls.e('task-check')" />
    </span>
    <div :class="cls.e('task-body')">
      <slot />
    </div>
  </li>
</template>

<script lang="ts" setup>
import { Check } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'

defineOptions({ name: 'AiMdListItem' })

const { checked = null } = defineProps<{ checked?: boolean | null }>()

const cls = bem('ai-md')
</script>
