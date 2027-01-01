import type { AiOrbReaction, AiOrbStatus } from './types'

export type Rgb = [number, number, number]

export interface AiOrbRenderer {
  setStatus(status: AiOrbStatus): void
  trigger(reaction: AiOrbReaction): void
  setTint(tint: Rgb): void
  poke(): void
  resize(size: number): void
  start(): void
  stop(): void
  renderOnce(): void
}

const MAX_SPREAD = 0.22
const POKE_DURATION = 1.8
const POKE_PEAK_AT = 0.15
const PARTICLE_COUNT = 48
const SPHERE_RADIUS = 0.74
const U_RADIUS = 0.58
const U_TOP = 0.82
const U_BEND = -0.21
const DEFAULT_TINT: Rgb = [0.13, 0.15, 0.19]

// [spin, pulse, rhythm, spread]
const STATUS: Record<AiOrbStatus, readonly [number, number, number, number]> = {
  idle: [0.35, 0.02, 0, 0],
  thinking: [1.5, 0.03, 0, MAX_SPREAD],
  speaking: [0.65, 0.12, 0.7, 0],
  'tool-calling': [0.65, 0.02, 0, 0]
}

// [duration, burst, shake, glow, dim]
const REACTIONS: Record<AiOrbReaction, readonly [number, number, number, number, number]> = {
  happy: [1.3, MAX_SPREAD, 0, 0.8, 0],
  shock: [0.7, MAX_SPREAD, 0.05, 1, 0],
  frustrated: [1.2, 0, 0.07, 0, 0.45]
}

const smoothstep = (e0: number, e1: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return k * k * (3 - 2 * k)
}

// 黄金角均匀铺满球面。U 字内外两排分别按弧长排点，顶端对齐。
const PARTICLES = Array.from({ length: PARTICLE_COUNT }, (_, i) => {
  const y = 1 - (2 * i + 1) / PARTICLE_COUNT
  const ring = Math.sqrt(1 - y * y)
  const phi = i * 2.3999632

  // 同一纬度的粒子分别去往两侧，收拢时不必穿过整个字形。
  const right = i % 4 >= 2
  const row = Math.floor(i / 4) / (PARTICLE_COUNT / 2 - 1)
  const radius = U_RADIUS + (i % 2 ? 0.1 : -0.1)
  const leg = U_TOP - U_BEND
  const s = row * (2 * leg + Math.PI * radius)
  const angle = Math.max(0, s - leg) / radius
  return {
    x: Math.cos(phi) * ring,
    y,
    z: Math.sin(phi) * ring,
    ux: (right ? 1 : -1) * Math.cos(angle) * radius,
    uy: U_TOP - Math.min(s, leg) - Math.sin(angle) * radius,
    variation: Math.sin(i),
    delay: (right ? 1 - row : row) * 0.4
  }
})

function computePx(size: number): number {
  return Math.max(1, Math.round(size * Math.min(globalThis.devicePixelRatio || 1, 2)))
}

function createSprite(size: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  return canvas.getContext('2d')
}

export function createOrbRenderer(
  canvas: HTMLCanvasElement,
  options: { size: number; status?: AiOrbStatus }
): AiOrbRenderer | null {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const dot = createSprite(16)
  const glow = createSprite(64)
  if (!dot || !glow) return null

  let px = computePx(options.size)
  canvas.width = canvas.height = px
  let status: AiOrbStatus = options.status ?? 'idle'
  let target = STATUS[status]
  const cur: [number, number, number, number] = [...target]
  let color = ''
  let luma = 0

  let rafId = 0
  let running = false
  let t = 0.5
  let lastAt = 0
  let spin = 0
  let breathPhase = 0
  let ripplePhase = 0
  let morph = 0
  let reaction: { type: AiOrbReaction; startAt: number } | null = null
  let spread: { startAt: number; from: number } | null = null

  // 固定分辨率的精灵随 drawImage 缩放，换色时才重绘。
  const setTint = ([r, g, b]: Rgb) => {
    const rgb = `${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)}`
    const next = `rgb(${rgb})`
    if (color === next) return
    color = next
    luma = r * 0.3 + g * 0.59 + b * 0.11
    for (const sprite of [dot, glow]) {
      const d = sprite.canvas.width
      const h = d / 2
      const grad = sprite.createRadialGradient(h, h, 0, h, h, h)
      if (sprite === dot) {
        grad.addColorStop(0.55, color)
      } else {
        grad.addColorStop(0, `rgba(${rgb},0.16)`)
        grad.addColorStop(0.55, `rgba(${rgb},0.07)`)
      }
      grad.addColorStop(1, `rgba(${rgb},0)`)
      sprite.fillStyle = grad
      sprite.clearRect(0, 0, d, d)
      sprite.fillRect(0, 0, d, d)
    }
    if (!running) draw()
  }

  function spreadAt(time: number) {
    if (!spread) return 0
    const p = (time - spread.startAt) / POKE_DURATION
    if (p >= 1) {
      spread = null
      return 0
    }
    const k = p / POKE_PEAK_AT
    return MAX_SPREAD * k * Math.exp(1 - k) + spread.from * Math.max(1 - k, 0)
  }

  const draw = (dt = 0) => {
    const still = !running
    const decay = still ? 0 : Math.exp(-dt * 5)
    for (let i = 0; i < cur.length; i++) cur[i] = target[i]! + (cur[i]! - target[i]!) * decay
    const [speed, pulse, rhythm, expansion] = cur
    const shape = status === 'tool-calling' ? 1 : 0
    morph = shape + (morph - shape) * decay

    let burstFx = 0
    let shake = 0
    let glowFx = 0
    let dim = 0
    if (reaction) {
      const def = REACTIONS[reaction.type]
      const p = (t - reaction.startAt) / def[0]
      const w = p < 1 ? smoothstep(0, 1, Math.min(p / 0.12, (1 - p) / 0.22)) : 0
      burstFx = def[1] * Math.sin(p * Math.PI * 1.5) * w
      shake = def[2] * Math.exp(-p * 4) * Math.sin(p * 60) * w
      glowFx = def[3] * Math.sin(p * Math.PI) * w
      dim = def[4] * w
      if (p >= 1) reaction = null
    }

    const amount = spreadAt(t)
    const burst = Math.min(burstFx + amount + expansion, MAX_SPREAD)
    const span = expansion / MAX_SPREAD
    const syl = still || rhythm < 0.001 ? 0 : 0.5 + 0.5 * Math.sin(t * 24)
    const beat = syl * syl * (0.5 + 0.5 * Math.sin(t * 1.7) * Math.sin(t * 0.9 + 1.2))
    spin += speed * dt
    breathPhase += (1.3 + 2.7 * span) * dt
    ripplePhase += dt * (3 + 22 * beat)
    const breath = still ? 0 : Math.sin(breathPhase)
    const breathAmt = pulse * (0.5 * breath + 0.5 * beat)
    const ripple = still ? 0 : rhythm * (0.3 + 0.7 * beat)
    const opacity = 1 - dim

    const half = px * 0.5
    const cx = half + shake * half
    const intensity =
      (1 + glowFx + amount * 1.5) *
      (0.55 + 0.55 * luma) *
      (1 + 0.3 * breath + 0.6 * rhythm * beat) *
      opacity

    ctx.clearRect(0, 0, px, px)

    const letterMix = smoothstep(0.3, 0.9, morph)
    const sphereGlow = (1 - letterMix) * intensity
    if (sphereGlow > 0.005) {
      const glowR = Math.min(half, half * SPHERE_RADIUS * (1 + burst * 0.4) * (1.25 + 0.55 * span))
      ctx.globalAlpha = Math.min(1, sphereGlow)
      ctx.drawImage(glow.canvas, cx - glowR, half - glowR, glowR * 2, glowR * 2)
    }

    const u = 0.81 * half * (1 + breathAmt + burst * 0.3)
    const letterGlow = letterMix * intensity
    if (letterGlow > 0.005) {
      const radius = U_RADIUS * u
      const top = half - U_TOP * u
      const bend = half - U_BEND * u
      ctx.lineCap = 'round'
      ctx.strokeStyle = color
      ctx.beginPath()
      ctx.moveTo(cx - radius, top)
      ctx.lineTo(cx - radius, bend)
      ctx.arc(cx, bend, radius, Math.PI, 0, true)
      ctx.lineTo(cx + radius, top)
      ctx.lineWidth = px * 0.18
      ctx.globalAlpha = 0.055 * letterGlow
      ctx.stroke()
      ctx.lineWidth = px * 0.1
      ctx.globalAlpha = 0.08 * letterGlow
      ctx.stroke()
    }

    // 整球共享旋转角，避免逐点求三角函数。
    const yaw = spin + 0.2 * Math.sin(spin * 1.3)
    const cy = Math.cos(yaw)
    const sy = Math.sin(yaw)
    const tiltX = 0.45 * Math.sin(t * 0.37)
    const tiltZ = 0.3 * Math.cos(t * 0.29)
    const cxT = Math.cos(tiltX)
    const sxT = Math.sin(tiltX)
    const czT = Math.cos(tiltZ)
    const szT = Math.sin(tiltZ)
    const baseR = Math.max(1.15, 0.038 * px)

    for (const p of PARTICLES) {
      const m = smoothstep(p.delay, p.delay + 0.55, morph)
      let x = p.ux * u
      let y = p.uy * u
      let radius = baseR * 0.73
      let alpha = 1

      if (m < 1) {
        const x1 = p.x * cy + p.z * sy
        const z1 = p.z * cy - p.x * sy
        const y2 = p.y * cxT - z1 * sxT
        const z = p.y * sxT + z1 * cxT
        const rx = x1 * czT - y2 * szT
        const ry = x1 * szT + y2 * czT
        const scale = 1 + breathAmt + burst * (0.75 + 0.25 * p.variation)
        const r = (8 * SPHERE_RADIUS * half * scale) / (8 - z * scale)
        x += (rx * r - x) * (1 - m)
        y += (ry * r - y) * (1 - m)
        radius += (baseR * (0.82 + 0.3 * z) * (1 + 0.1 * p.variation) - radius) * (1 - m)

        // 侧光与景深连续过渡，粒子转到轮廓时仍可见。
        const light = smoothstep(-0.7, 0.97, z + 0.12 * (ry - rx))
        const wave = ripple > 0.001 ? 1 + ripple * Math.sin(z * 9 - ripplePhase) : 1
        alpha = m + (1 - m) * light * wave
      }

      if (alpha < 0.01) continue
      ctx.globalAlpha = Math.min(1, alpha * opacity)
      ctx.drawImage(dot.canvas, cx + x - radius, half - y - radius, radius * 2, radius * 2)
    }
    ctx.globalAlpha = 1
  }

  function tick(now: number) {
    if (!running) return
    const calm =
      (status === 'idle' || status === 'tool-calling') &&
      !reaction &&
      !spread &&
      Math.abs((status === 'tool-calling' ? 1 : 0) - morph) < 0.001
    if (lastAt && now - lastAt < (calm ? 30 : 12)) {
      rafId = requestAnimationFrame(tick)
      return
    }
    const dt = lastAt ? Math.min((now - lastAt) / 1000, 0.05) : 1 / 60
    lastAt = now
    t += dt
    draw(dt)
    rafId = requestAnimationFrame(tick)
  }

  const renderOnce = () => {
    spread = null
    if (reaction) t = reaction.startAt + REACTIONS[reaction.type][0] * 0.45
    draw()
  }

  setTint(DEFAULT_TINT)

  return {
    setStatus(next) {
      status = next
      target = STATUS[next]
      if (!running) renderOnce()
    },
    trigger(type) {
      reaction = { type, startAt: t }
      if (!running) renderOnce()
    },
    setTint,
    poke() {
      if (!running) return
      spread = { startAt: t, from: spreadAt(t) }
    },
    resize(next) {
      const nextPx = computePx(next)
      if (nextPx === px) return
      px = nextPx
      canvas.width = canvas.height = px
      draw()
    },
    start() {
      if (running) return
      running = true
      lastAt = 0
      rafId = requestAnimationFrame(tick)
    },
    stop() {
      running = false
      cancelAnimationFrame(rafId)
      rafId = 0
    },
    renderOnce
  }
}
