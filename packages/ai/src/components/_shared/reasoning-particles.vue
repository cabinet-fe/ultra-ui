<template>
  <canvas ref="canvas" :class="cls.b" width="480" height="44" />
</template>

<script lang="ts" setup>
import { bem } from '@veltra/utils'
import { onMounted, onScopeDispose, useTemplateRef } from 'vue'

defineOptions({ name: 'UAiReasoningParticles' })

const cls = bem('ai-reasoning-particles')
const canvas = useTemplateRef('canvas')

onMounted(() => {
  const el = canvas.value!
  const ctx = el.getContext('2d')
  if (!ctx) return

  // 以 240 × 22 为逻辑尺寸，双倍采样后随胶囊缩放。
  ctx.scale(2, 2)
  ctx.fillStyle = getComputedStyle(el).color
  const particles = Array.from({ length: 120 }, (_, i) => ({
    x: Math.random() * 240,
    offset: (Math.random() - 0.5) * (i % 3 ? 8 : 22),
    speed: 18 + Math.random() * 55,
    radius: 0.3 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
    streak: i % 12 === 0
  }))

  const draw = (time: number) => {
    ctx.clearRect(0, 0, 240, 22)
    for (const p of particles) {
      const x = (p.x + time * p.speed) % 240
      const y = 11 + p.offset + 3 * Math.sin(x / 24 - time * 2) + 1.5 * Math.sin(p.phase + time)
      const light = 0.65 + 0.35 * Math.sin(p.phase + time * 3)

      if (p.streak) {
        // 拖尾逐渐淡出，头部叠加一圈柔光。
        for (let i = 8; i > 0; i--) {
          ctx.globalAlpha = light * (9 - i) * 0.045
          ctx.fillRect(x - i, y - 0.5, 1, 1)
        }
        ctx.globalAlpha = light * 0.22
        ctx.beginPath()
        ctx.arc(x, y, 2.4, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.globalAlpha = light
      ctx.beginPath()
      ctx.arc(x, y, p.streak ? 1.1 : p.radius, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  let frame = 0
  function animate(now: number) {
    draw(now / 1000)
    frame = requestAnimationFrame(animate)
  }

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const syncMotion = () => {
    cancelAnimationFrame(frame)
    if (motion.matches) draw(0)
    else animate(performance.now())
  }
  syncMotion()
  motion.addEventListener('change', syncMotion)
  onScopeDispose(() => {
    cancelAnimationFrame(frame)
    motion.removeEventListener('change', syncMotion)
  })
})
</script>
