<template>
  <span>{{ formatted }}</span>
</template>

<script lang="ts" setup>
import { computed, onWatcherCleanup, ref, watch } from 'vue'

import { formatDuration } from './format-duration'

defineOptions({ name: 'AiElapsedTimer' })

const { running, startAt } = defineProps<{ running: boolean; startAt?: number }>()

const anchor = ref(startAt ?? Date.now())
const now = ref(Date.now())

watch(
  [() => running, () => startAt],
  ([isRunning, nextStart]) => {
    if (nextStart !== undefined) anchor.value = nextStart
    else if (isRunning) anchor.value = Date.now()
    now.value = Date.now()
    if (!isRunning) return

    const timer = setInterval(() => {
      now.value = Date.now()
    }, 100)
    onWatcherCleanup(() => clearInterval(timer))
  },
  { immediate: true }
)

const formatted = computed(() => formatDuration(Math.max(0, now.value - anchor.value)))
</script>
