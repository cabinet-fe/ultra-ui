<template>
  <canvas
    ref="canvasRef"
    :class="cls.b"
    :style="{ width: `${size}px`, height: `${size}px` }"
    aria-hidden="true"
    @pointerdown="renderer?.poke()"
    @click="emit('click')"
  />
</template>

<script lang="ts" setup>
import { bem } from '@veltra/utils'
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'

import type { AiOrbEmits, AiOrbExposed, AiOrbProps } from '../../types/ai-orb'
import { createOrbRenderer, type AiOrbRenderer } from './orb-renderer'

defineOptions({ name: 'UAiOrb' })

const { size = 48, status = 'idle' } = defineProps<AiOrbProps>()
const emit = defineEmits<AiOrbEmits>()

const cls = bem('ai-orb')
const canvasRef = useTemplateRef<HTMLCanvasElement>('canvasRef')
const cleanups: (() => void)[] = []
let renderer: AiOrbRenderer | null = null

const syncTint = () => {
  const el = canvasRef.value
  if (!el) return
  const s = getComputedStyle(el)
  const rgb = (s.getPropertyValue('--u-text-color-title-rgb').trim() || s.color).match(/[\d.]+/g)
  if (rgb && rgb.length >= 3) renderer?.setTint([+rgb[0]! / 255, +rgb[1]! / 255, +rgb[2]! / 255])
}

const listen = (mql: MediaQueryList | undefined, fn: () => void) => {
  mql?.addEventListener?.('change', fn)
  cleanups.push(() => mql?.removeEventListener?.('change', fn))
}

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return
  renderer = createOrbRenderer(canvas, { size, status })
  syncTint()

  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  const syncPlay = (visible: boolean) => {
    if (visible && !motion?.matches) renderer?.start()
    else renderer?.stop()
    if (motion?.matches) renderer?.renderOnce()
  }
  listen(motion, () => syncPlay(true))
  listen(window.matchMedia?.('(prefers-color-scheme: dark)'), syncTint)

  if (typeof MutationObserver !== 'undefined') {
    const mo = new MutationObserver(syncTint)
    const opts = { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] }
    for (const el of [document.documentElement, document.body]) if (el) mo.observe(el, opts)
    cleanups.push(() => mo.disconnect())
  }

  if (typeof IntersectionObserver === 'undefined') return syncPlay(true)
  const io = new IntersectionObserver((e) => syncPlay(e[0]?.isIntersecting ?? true))
  io.observe(canvas)
  cleanups.push(() => io.disconnect())
})

watch(
  () => status,
  (s) => renderer?.setStatus(s)
)
watch(
  () => size,
  (s) => renderer?.resize(s)
)
defineExpose<AiOrbExposed>({ react: (r) => renderer?.trigger(r) })

onBeforeUnmount(() => {
  cleanups.forEach((fn) => fn())
  renderer?.stop()
  renderer = null
})
</script>
