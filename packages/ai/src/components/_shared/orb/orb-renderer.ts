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

function computePx(size: number): number {
  return Math.max(1, Math.round(size * Math.min(globalThis.devicePixelRatio || 1, 2)))
}

function createOffscreenCanvas(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  const el = document.createElement('canvas')
  el.width = width
  el.height = height
  return el
}

/**
 * Canvas 2D 粒子球渲染器：
 * - 离屏小画布缓存单颗抗锯齿粒子与星云径向辉光（仅 tint / px 变更时重建），主循环用 drawImage 零路径/零渐变开销；
 * - 逐帧零数组/字符串分配，U 字稳态跳过 3D 旋转三角函数；
 * - 安静时 30fps（30ms 门控）、活跃时 60fps（12ms 门控消除 60Hz 屏掉帧）。
 */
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
  const cur: [number, number, number, number] = [target[0], target[1], target[2], target[3]]
  const tint: Rgb = [DEFAULT_TINT[0], DEFAULT_TINT[1], DEFAULT_TINT[2]]
  const tintTarget: Rgb = [DEFAULT_TINT[0], DEFAULT_TINT[1], DEFAULT_TINT[2]]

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

  // 离屏精灵缓存与颜色字符串缓存（仅量化 RGB 或 px 变更时重建）
  let cachedR = -1
  let cachedG = -1
  let cachedB = -1
  let cachedPx = -1
  let rgbSolid = ''
  let rgbaPrefix = ''
  let dotSprite: HTMLCanvasElement | null = null
  let glowSprite: HTMLCanvasElement | null = null
  const canDrawImage = typeof ctx.drawImage === 'function'

  function ensureSprites(r: number, g: number, b: number) {
    if (r === cachedR && g === cachedG && b === cachedB && px === cachedPx) return
    cachedR = r
    cachedG = g
    cachedB = b
    cachedPx = px
    rgbSolid = `rgb(${r},${g},${b})`
    rgbaPrefix = `rgba(${r},${g},${b},`

    if (!canDrawImage) {
      dotSprite = null
      glowSprite = null
      return
    }

    // 单颗抗锯齿粒子精灵（2× 过采样绘制，drawImage 缩放柔滑无锯齿）
    const dotDim = Math.max(12, Math.ceil(Math.max(1, 0.032 * px) * 4))
    const dotCanvas = createOffscreenCanvas(dotDim, dotDim)
    const dotCtx = dotCanvas?.getContext('2d')
    if (dotCanvas && dotCtx) {
      const halfDot = dotDim * 0.5
      const dotR = halfDot - 1
      const dotGrad = dotCtx.createRadialGradient(
        halfDot,
        halfDot,
        dotR * 0.68,
        halfDot,
        halfDot,
        halfDot
      )
      dotGrad.addColorStop(0, `${rgbaPrefix}1)`)
      dotGrad.addColorStop(0.85, `${rgbaPrefix}0.92)`)
      dotGrad.addColorStop(1, `${rgbaPrefix}0)`)
      dotCtx.fillStyle = dotGrad
      dotCtx.beginPath()
      dotCtx.arc(halfDot, halfDot, halfDot, 0, TAU)
      dotCtx.fill()
      dotSprite = dotCanvas
    } else {
      dotSprite = null
    }

    // 星云辉光精灵（主循环只需按 glowR 缩放并调整 globalAlpha）
    const glowDim = Math.max(32, Math.min(256, px))
    const glowCanvas = createOffscreenCanvas(glowDim, glowDim)
    const glowCtx = glowCanvas?.getContext('2d')
    if (glowCanvas && glowCtx) {
      const halfGlow = glowDim * 0.5
      const grad = glowCtx.createRadialGradient(halfGlow, halfGlow, 0, halfGlow, halfGlow, halfGlow)
      grad.addColorStop(0, `${rgbaPrefix}0.15)`)
      grad.addColorStop(0.5, `${rgbaPrefix}0.05)`)
      grad.addColorStop(1, `${rgbaPrefix}0)`)
      glowCtx.fillStyle = grad
      glowCtx.beginPath()
      glowCtx.arc(halfGlow, halfGlow, halfGlow, 0, TAU)
      glowCtx.fill()
      glowSprite = glowCanvas
    } else {
      glowSprite = null
    }
  }

  function applySize() {
    px = computePx(size)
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
    cur[0] += (target[0] - cur[0]) * ease
    cur[1] += (target[1] - cur[1]) * ease
    cur[2] += (target[2] - cur[2]) * ease
    cur[3] += (target[3] - cur[3]) * ease

    tint[0] += (tintTarget[0] - tint[0]) * ease
    tint[1] += (tintTarget[1] - tint[1]) * ease
    tint[2] += (tintTarget[2] - tint[2]) * ease

    const shape = status === 'tool-calling' ? 1 : 0
    morph = still ? shape : morph + (shape - morph) * ease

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
    const r = Math.round(tint[0] * 255)
    const g = Math.round(tint[1] * 255)
    const b = Math.round(tint[2] * 255)
    ensureSprites(r, g, b)

    const luma = tint[0] * 0.3 + tint[1] * 0.59 + tint[2] * 0.11
    const intensity =
      (1 + glowFx + amount * 1.5) *
      (0.55 + 0.55 * luma) *
      (1 + 0.3 * breath + 0.6 * cur[2] * beat) *
      opacity

    ctx.clearRect(0, 0, px, px)

    // 淡雅星云辉光：球体使用离屏径向辉光精灵，U 字态切为柔和笔画光晕
    const letterMix = smoothstep(0.3, 0.9, morph)
    const sphereGlow = (1 - letterMix) * intensity
    if (sphereGlow > 0.005) {
      const glowR = Math.min(half, half * SPHERE_RADIUS * (1 + burst * 0.4) * (1.25 + 0.55 * span))
      if (glowSprite) {
        ctx.globalAlpha = Math.min(1, sphereGlow)
        const diameter = glowR * 2
        ctx.drawImage(glowSprite, cx - glowR, half - glowR, diameter, diameter)
        ctx.globalAlpha = 1
      } else {
        const grad = ctx.createRadialGradient(cx, half, 0, cx, half, glowR)
        grad.addColorStop(0, `${rgbaPrefix}${0.15 * sphereGlow})`)
        grad.addColorStop(0.5, `${rgbaPrefix}${0.05 * sphereGlow})`)
        grad.addColorStop(1, `${rgbaPrefix}0)`)
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(cx, half, glowR, 0, TAU)
        ctx.fill()
      }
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
      ctx.strokeStyle = `${rgbaPrefix}${0.055 * letterGlow})`
      ctx.stroke()
      ctx.lineWidth = px * 0.1
      ctx.strokeStyle = `${rgbaPrefix}${0.08 * letterGlow})`
      ctx.stroke()
    }

    // 48 颗 3D 粒子：差速自转 + 缓慢进动倾角 + 轻柔微闪
    const swirlAmp = (0.25 + cur[0] * 0.15) * Math.sin(spin * 1.3)
    const tiltX = 0.45 * Math.sin(t * 0.37)
    const tiltZ = 0.3 * Math.cos(t * 0.29)
    const cxT = Math.cos(tiltX)
    const sxT = Math.sin(tiltX)
    const czT = Math.cos(tiltZ)
    const szT = Math.sin(tiltZ)
    const uScale = 1 + breathAmt + burst * 0.5
    const baseR = Math.max(1, 0.032 * px)
    if (!dotSprite) ctx.fillStyle = rgbSolid

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = PARTICLES[i]!
      const m = smoothstep(p.along * 0.4, p.along * 0.4 + 0.55, morph)

      let x: number
      let y: number
      let z: number
      let depth: number
      let twinkle: number
      let wave: number

      if (m > 0.999) {
        // U 字稳态直接落位目标点，跳过每颗粒子的 3D 旋转三角函数
        x = p.ux * uScale
        y = p.uy * uScale
        z = 0.7
        depth = 1
        twinkle = 1
        wave = 1
      } else {
        const ay = spin + swirlAmp * (1 - 0.75 * p.y * p.y)
        const cyA = Math.cos(ay)
        const syA = Math.sin(ay)
        const x1 = p.x * cyA + p.z * syA
        const z1 = -p.x * syA + p.z * cyA
        const y2 = p.y * cxT - z1 * sxT
        const pz = p.y * sxT + z1 * cxT
        const px3 = x1 * czT - y2 * szT
        const py3 = x1 * szT + y2 * czT

        const invM = 1 - m
        const s = 1 + breathAmt + burst * (0.5 + p.h)
        x = px3 * s * invM + p.ux * uScale * m
        y = py3 * s * invM + p.uy * uScale * m
        z = pz * s * invM + 0.7 * m + Math.sin(m * Math.PI) * 1.4
        depth = pz * invM + m
        twinkle = (0.88 + 0.12 * Math.sin(t * 2.4 + p.h * TAU)) * invM + m
        wave = (1 + ripple * Math.sin(pz * 9 - ripplePhase)) * invM + m
      }

      const alpha = Math.min(
        1,
        (0.06 + 0.94 * smoothstep(-0.5, 0.9, depth)) * Math.abs(depth) * wave * twinkle * opacity
      )
      if (alpha < 0.01) continue

      const persp = (8 / (8 - z)) * SPHERE_RADIUS
      const sx = cx + x * persp * half
      const sy = half - y * persp * half
      const pr = baseR * (0.8 + 0.28 * depth) * ((0.86 + 0.28 * p.h) * (1 - m) + 0.65 * m)

      ctx.globalAlpha = alpha
      if (dotSprite) {
        const d = pr * 2
        ctx.drawImage(dotSprite, sx - pr, sy - pr, d, d)
      } else {
        ctx.beginPath()
        ctx.arc(sx, sy, pr, 0, TAU)
        ctx.fill()
      }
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
      tintTarget[0] = next[0]
      tintTarget[1] = next[1]
      tintTarget[2] = next[2]
      if (!running) {
        tint[0] = next[0]
        tint[1] = next[1]
        tint[2] = next[2]
        draw(true)
      }
    },
    poke() {
      if (!running) return
      spread = { startAt: t, from: spreadAt(t) }
    },
    resize(next) {
      const nextPx = computePx(next)
      if (next === size && nextPx === px) return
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
