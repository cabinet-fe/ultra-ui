<template>
  <canvas
    ref="canvasRef"
    :class="[cls.b, bem.is('interactive', isInteractive)]"
    :style="{ width: `${size}px`, height: `${size}px` }"
    :role="isInteractive ? 'button' : undefined"
    :tabindex="isInteractive ? 0 : undefined"
    :aria-label="isInteractive ? label : undefined"
    :aria-hidden="isInteractive ? undefined : 'true'"
    @pointerdown="renderer?.poke()"
    @click="emit('click')"
    @keydown.enter.prevent="handleActivate"
    @keydown.space.prevent="handleActivate"
  />
</template>

<script lang="ts" setup>
import { bem } from '@veltra/utils'
import {
  computed,
  getCurrentInstance,
  onBeforeUnmount,
  onMounted,
  useTemplateRef,
  watch
} from 'vue'

import { createOrbRenderer, type AiOrbRenderer } from './orb-renderer'
import type { AiOrbEmits, AiOrbExposed, AiOrbProps } from './types'

defineOptions({ name: 'UAiOrb' })

const { size = 48, status = 'idle', interactive, label = 'AI 状态球' } = defineProps<AiOrbProps>()

const emit = defineEmits<AiOrbEmits>()

const cls = bem('ai-orb')
const instance = getCurrentInstance()
const canvasRef = useTemplateRef<HTMLCanvasElement>('canvasRef')
const cleanups: (() => void)[] = []
let renderer: AiOrbRenderer | null = null
let tintRafId = 0

const isInteractive = computed(() => {
  const vnodeProps = instance?.vnode.props
  if (vnodeProps && 'interactive' in vnodeProps) return Boolean(interactive)
  return Boolean(vnodeProps?.onClick)
})

const handleActivate = () => {
  if (!isInteractive.value) return
  renderer?.poke()
  emit('click')
}

const syncTint = () => {
  const el = canvasRef.value
  if (!el) return
  const s = getComputedStyle(el)
  const rgb = (s.getPropertyValue('--u-text-color-title-rgb').trim() || s.color).match(/[\d.]+/g)
  if (rgb && rgb.length >= 3) renderer?.setTint([+rgb[0]! / 255, +rgb[1]! / 255, +rgb[2]! / 255])
}

/** 经 rAF 合并主题切换产生的多次属性变更，避免同步强制回流 */
const scheduleSyncTint = () => {
  if (tintRafId) return
  if (typeof requestAnimationFrame === 'function') {
    tintRafId = requestAnimationFrame(() => {
      tintRafId = 0
      syncTint()
    })
  } else {
    syncTint()
  }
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

  let isVisible = typeof IntersectionObserver === 'undefined'
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  const syncPlay = (visible: boolean) => {
    isVisible = visible
    if (visible && !motion?.matches) renderer?.start()
    else renderer?.stop()
    if (motion?.matches) renderer?.renderOnce()
  }
  listen(motion, () => syncPlay(isVisible))
  listen(window.matchMedia?.('(prefers-color-scheme: dark)'), scheduleSyncTint)

  // 监听设备像素比变更（跨屏拖动 / 缩放页面时重建清晰画布）
  let dprCleanup: (() => void) | undefined
  const watchDpr = () => {
    dprCleanup?.()
    const dpr = window.devicePixelRatio || 1
    const mql = window.matchMedia?.(`(resolution: ${dpr}dppx)`)
    if (!mql?.addEventListener) return
    const onDprChange = () => {
      renderer?.resize(size)
      watchDpr()
    }
    mql.addEventListener('change', onDprChange, { once: true })
    dprCleanup = () => mql.removeEventListener('change', onDprChange)
  }
  watchDpr()
  cleanups.push(() => dprCleanup?.())

  // 仅监听 documentElement 主题属性，不观察 document.body（防止页面拖拽触发强制回流）
  if (typeof MutationObserver !== 'undefined') {
    const mo = new MutationObserver(scheduleSyncTint)
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-theme']
    })
    cleanups.push(() => mo.disconnect())
  }

  if (typeof IntersectionObserver === 'undefined') {
    syncPlay(true)
    return
  }
  const io = new IntersectionObserver((entries) => syncPlay(entries[0]?.isIntersecting ?? true))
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
  if (tintRafId && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(tintRafId)
    tintRafId = 0
  }
  cleanups.forEach((fn) => fn())
  renderer?.stop()
  renderer = null
})
</script>
