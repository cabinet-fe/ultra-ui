import type { AiOrbReaction, AiOrbStatus } from '../../types/ai-orb'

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
const TAU = Math.PI * 2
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

const hash = (n: number) => {
  const x = Math.sin(n) * 43758.5453
  return x - Math.floor(x)
}

const smoothstep = (e0: number, e1: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return k * k * (3 - 2 * k)
}

// 预计算 48 颗粒子的球面坐标与 U 字形双排目标点，逐帧零分配
const PARTICLES = Array.from({ length: PARTICLE_COUNT }, (_, i) => {
  const along = (i + 0.5) / PARTICLE_COUNT
  const y0 = 1 - 2 * along
  const ring = Math.sqrt(1 - y0 * y0)
  const phi = i * 2.3999632
  const x0 = Math.cos(phi) * ring + (hash(i + 11) - 0.5) * 0.15
  const y1 = y0 + (hash(i + 23) - 0.5) * 0.15
  const z0 = Math.sin(phi) * ring + (hash(i + 37) - 0.5) * 0.15
  const inv = 1 / (Math.hypot(x0, y1, z0) || 1)

  const leg = 0.92
  const s = along * (2 * leg + Math.PI * 0.5)
  const a = Math.PI + (s - leg) / 0.5
  const [ux, uy, nx, ny] =
    s < leg
      ? [-0.5, 0.62 - s, -1, 0]
      : s < leg + Math.PI * 0.5
        ? [Math.cos(a) * 0.5, -0.3 + Math.sin(a) * 0.5, Math.cos(a), Math.sin(a)]
        : [0.5, -0.3 + s - leg - Math.PI * 0.5, 1, 0]
  const side = i % 2 === 0 ? -0.09 : 0.09
  return {
    x: x0 * inv,
    y: y1 * inv,
    z: z0 * inv,
    ux: (ux + nx * side) * 1.3,
    uy: (uy + 0.135 + ny * side) * 1.3,
    h: hash(i + 97),
    along
  }
})

/** Canvas 2D 粒子球渲染器：淡雅辉光 + 48 颗 3D 粒子，安静时降到 30fps */
export function createOrbRenderer(
  canvas: HTMLCanvasElement,
  options: { size: number; status?: AiOrbStatus }
): AiOrbRenderer | null {
  const context = canvas.getContext('2d')
  if (!context) return null
  const ctx = context

  let size = options.size
  let px = 1
  let status: AiOrbStatus = options.status ?? 'idle'
  let target = STATUS[status]
  const cur: [number, number, number, number] = [...target]
  let tint: Rgb = [...DEFAULT_TINT]
  let tintTarget = tint

  let rafId = 0
  let running = false
  let t = 0
  let lastAt = 0
  let dt = 1 / 60
  let spin = 0
  let breathPhase = 0
  let ripplePhase = 0
  let morph = 0
  let reaction: { type: AiOrbReaction; startAt: number } | null = null
  let spread: { startAt: number; from: number } | null = null

  function applySize() {
    px = Math.max(1, Math.round(size * Math.min(globalThis.devicePixelRatio || 1, 2)))
    canvas.width = canvas.height = px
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

  function draw(still = false) {
    const ease = still ? 1 : 1 - Math.exp(-dt * 5)
    for (let i = 0; i < 4; i++) cur[i] = cur[i]! + (target[i]! - cur[i]!) * ease
    for (let i = 0; i < 3; i++) tint[i] = tint[i]! + (tintTarget[i]! - tint[i]!) * ease
    const shape = status === 'tool-calling' ? 1 : 0
    morph = still ? shape : morph + (shape - morph) * ease

    let burstFx = 0
    let shake = 0
    let glowFx = 0
    let dim = 0
    if (reaction) {
      const [dur, b, sh, gl, dm] = REACTIONS[reaction.type]
      const p = (t - reaction.startAt) / dur
      const w = p < 1 ? smoothstep(0, 1, Math.min(p / 0.12, (1 - p) / 0.22)) : 0
      burstFx = b * Math.sin(p * Math.PI * 1.5) * w
      shake = sh * Math.exp(-p * 4) * Math.sin(p * 60) * w
      glowFx = gl * Math.sin(p * Math.PI) * w
      dim = dm * w
      if (p >= 1) reaction = null
    }

    const amount = spreadAt(t)
    const burst = Math.min(burstFx + amount + cur[3], MAX_SPREAD)
    const span = cur[3] / MAX_SPREAD
    const syl = 0.5 + 0.5 * Math.sin(t * 24)
    const beat = still ? 0 : syl * syl * (0.5 + 0.5 * Math.sin(t * 1.7) * Math.sin(t * 0.9 + 1.2))
    spin += cur[0] * dt
    breathPhase += (1.3 + 2.7 * span) * dt
    ripplePhase += dt * (3 + 22 * beat)
    const breath = still ? 0 : Math.sin(breathPhase)
    const breathAmt = cur[1] * (0.5 * breath + 0.5 * beat)
    const ripple = still ? 0 : cur[2] * (0.3 + 0.7 * beat)
    const opacity = 1 - dim

    const half = px * 0.5
    const cx = half + shake * half
    const [r, g, b] = [
      Math.round(tint[0] * 255),
      Math.round(tint[1] * 255),
      Math.round(tint[2] * 255)
    ]
    const luma = tint[0] * 0.3 + tint[1] * 0.59 + tint[2] * 0.11
    const intensity =
      (1 + glowFx + amount * 1.5) *
      (0.55 + 0.55 * luma) *
      (1 + 0.3 * breath + 0.6 * cur[2] * beat) *
      opacity

    ctx.clearRect(0, 0, px, px)

    // 淡雅星云辉光：球体径向渐变，U 字态切为柔和笔画光晕
    const letterMix = smoothstep(0.3, 0.9, morph)
    const sphereGlow = (1 - letterMix) * intensity
    if (sphereGlow > 0.005) {
      const glowR = Math.min(half, half * SPHERE_RADIUS * (1 + burst * 0.4) * (1.25 + 0.55 * span))
      const grad = ctx.createRadialGradient(cx, half, 0, cx, half, glowR)
      grad.addColorStop(0, `rgba(${r},${g},${b},${0.15 * sphereGlow})`)
      grad.addColorStop(0.5, `rgba(${r},${g},${b},${0.05 * sphereGlow})`)
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(cx, half, glowR, 0, TAU)
      ctx.fill()
    }
    const letterGlow = letterMix * intensity
    if (letterGlow > 0.005) {
      const u = (8 / 7.3) * SPHERE_RADIUS * half * (1 + breathAmt + burst * 0.5)
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(cx - 0.65 * u, half - 0.9815 * u)
      ctx.lineTo(cx - 0.65 * u, half + 0.2145 * u)
      ctx.arc(cx, half + 0.2145 * u, 0.65 * u, Math.PI, 0, true)
      ctx.lineTo(cx + 0.65 * u, half - 0.9815 * u)
      ctx.lineWidth = px * 0.22
      ctx.strokeStyle = `rgba(${r},${g},${b},${0.055 * letterGlow})`
      ctx.stroke()
      ctx.lineWidth = px * 0.1
      ctx.strokeStyle = `rgba(${r},${g},${b},${0.08 * letterGlow})`
      ctx.stroke()
    }

    // 48 颗 3D 粒子：差速自转 + 缓慢进动倾角 + 轻柔微闪
    const swirlAmp = (0.25 + cur[0] * 0.15) * Math.sin(spin * 1.3)
    const tiltX = 0.45 * Math.sin(t * 0.37)
    const tiltZ = 0.3 * Math.cos(t * 0.29)
    const [cxT, sxT, czT, szT] = [
      Math.cos(tiltX),
      Math.sin(tiltX),
      Math.cos(tiltZ),
      Math.sin(tiltZ)
    ]
    const uScale = 1 + breathAmt + burst * 0.5
    const baseR = Math.max(1, 0.032 * px)
    ctx.fillStyle = `rgb(${r},${g},${b})`

    for (const p of PARTICLES) {
      const ay = spin + swirlAmp * (1 - 0.75 * p.y * p.y)
      const cyA = Math.cos(ay)
      const syA = Math.sin(ay)
      const x1 = p.x * cyA + p.z * syA
      const z1 = -p.x * syA + p.z * cyA
      const y2 = p.y * cxT - z1 * sxT
      const pz = p.y * sxT + z1 * cxT
      const px3 = x1 * czT - y2 * szT
      const py3 = x1 * szT + y2 * czT

      const s = 1 + breathAmt + burst * (0.5 + p.h)
      const m = smoothstep(p.along * 0.4, p.along * 0.4 + 0.55, morph)
      const x = px3 * s * (1 - m) + p.ux * uScale * m
      const y = py3 * s * (1 - m) + p.uy * uScale * m
      const z = pz * s * (1 - m) + 0.7 * m + Math.sin(m * Math.PI) * 1.4
      const persp = (8 / (8 - z)) * SPHERE_RADIUS
      const depth = pz * (1 - m) + m
      const twinkle = (0.88 + 0.12 * Math.sin(t * 2.4 + p.h * TAU)) * (1 - m) + m
      const wave = (1 + ripple * Math.sin(pz * 9 - ripplePhase)) * (1 - m) + m
      const alpha = Math.min(
        1,
        (0.06 + 0.94 * smoothstep(-0.5, 0.9, depth)) * Math.abs(depth) * wave * twinkle * opacity
      )
      if (alpha < 0.01) continue
      ctx.globalAlpha = alpha
      ctx.beginPath()
      ctx.arc(
        cx + x * persp * half,
        half - y * persp * half,
        baseR * (0.8 + 0.28 * depth) * ((0.86 + 0.28 * p.h) * (1 - m) + 0.65 * m),
        0,
        TAU
      )
      ctx.fill()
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
    if (lastAt && now - lastAt < (calm ? 32 : 15.5)) {
      rafId = requestAnimationFrame(tick)
      return
    }
    dt = lastAt ? Math.min((now - lastAt) / 1000, 0.05) : 1 / 60
    lastAt = now
    t += dt
    draw()
    rafId = requestAnimationFrame(tick)
  }

  const renderOnce = () => {
    dt = 1 / 60
    spread = null
    t = reaction ? reaction.startAt + REACTIONS[reaction.type][0] * 0.45 : 0.5
    draw(true)
  }

  applySize()
  renderOnce()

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
    setTint(next) {
      tintTarget = next
      if (!running) {
        tint = next
        draw(true)
      }
    },
    poke() {
      spread = { startAt: t, from: spreadAt(t) }
      if (!running) draw(true)
    },
    resize(next) {
      if (next === size) return
      size = next
      applySize()
      if (!running) draw(true)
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
