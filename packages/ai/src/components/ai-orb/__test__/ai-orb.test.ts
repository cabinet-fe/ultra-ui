// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick } from 'vue'

import type { AiOrbStatus } from '../../../types/ai-orb'
import UAiOrb from '../ai-orb.vue'
import { createOrbRenderer } from '../orb-renderer'

function createStub2D() {
  const frames: {
    dots: { x: number; y: number; r: number; a: number }[]
    glowStops: string[]
    strokes: number
    fillStyle: string
  }[] = []
  let cur = {
    dots: [] as { x: number; y: number; r: number; a: number }[],
    glowStops: [] as string[],
    strokes: 0,
    fillStyle: ''
  }

  const ctx = {
    frames,
    globalAlpha: 1,
    fillStyle: '' as unknown,
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    clearRect: () => {
      cur = { dots: [], glowStops: [], strokes: 0, fillStyle: '' }
      frames.push(cur)
    },
    createRadialGradient: () => ({
      addColorStop: (_offset: number, color: string) => cur.glowStops.push(color)
    }),
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: (x: number, y: number, r: number, _s: number, e: number) => {
      // 区分粒子圆点（完整圆且 fillStyle 为 rgb(...)）与辉光圆/U 弧
      if (e > 6 && typeof ctx.fillStyle === 'string' && ctx.fillStyle.startsWith('rgb(')) {
        cur.fillStyle = ctx.fillStyle
        cur.dots.push({ x, y, r, a: ctx.globalAlpha })
      }
    },
    fill: () => {},
    stroke: () => {
      cur.strokes++
    }
  }
  return ctx as unknown as CanvasRenderingContext2D & typeof ctx
}

function createStubCanvas(ctx: CanvasRenderingContext2D | null) {
  return {
    width: 0,
    height: 0,
    getContext: (type: string) => (type === '2d' ? ctx : null)
  } as unknown as HTMLCanvasElement
}

function createFrameDriver() {
  let queue: ((now: number) => void)[] = []
  let now = 0
  vi.stubGlobal('requestAnimationFrame', (cb: (time: number) => void) => {
    queue.push(cb)
    return queue.length
  })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  return {
    step(ms = 16) {
      now += ms
      const pending = queue
      queue = []
      for (const cb of pending) cb(now)
    },
    advance(totalMs: number, ms = 16) {
      for (let i = 0; i < Math.ceil(totalMs / ms); i++) this.step(ms)
    }
  }
}

function startRenderer(options: { size?: number; status?: AiOrbStatus } = {}) {
  const ctx = createStub2D()
  const canvas = createStubCanvas(ctx)
  const driver = createFrameDriver()
  const renderer = createOrbRenderer(canvas, { size: 48, ...options })
  if (!renderer) throw new Error('渲染器创建失败')
  renderer.start()
  return { ctx, canvas, driver, renderer, last: () => ctx.frames.at(-1)! }
}

const maxRadiusFromCenter = (dots: { x: number; y: number }[], half = 24) =>
  Math.max(...dots.map((d) => Math.hypot(d.x - half, d.y - half)))

describe('createOrbRenderer', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('初始化即画静态首帧；拿不到 2d 上下文时返回 null', () => {
    expect(createOrbRenderer(createStubCanvas(null), { size: 48 })).toBeNull()
    const ctx = createStub2D()
    createOrbRenderer(createStubCanvas(ctx), { size: 48 })
    expect(ctx.frames.length).toBe(1)
    expect(ctx.frames[0]!.dots.length).toBeGreaterThan(30)
    // 淡雅辉光：首帧中心透明度低于 0.15
    const alpha = Number(ctx.frames[0]!.glowStops[0]?.match(/,([\d.]+)\)$/)?.[1])
    expect(alpha).toBeGreaterThan(0)
    expect(alpha).toBeLessThan(0.15)
  })

  it('限制帧率：安静时 30fps，活跃或过渡中 60fps', () => {
    const { ctx, driver, renderer } = startRenderer()

    driver.advance(20 * 16.667, 16.667)
    expect(ctx.frames.length - 1).toBe(10)

    renderer.poke()
    const beforePoke = ctx.frames.length
    driver.advance(10 * 16.667, 16.667)
    expect(ctx.frames.length - beforePoke).toBe(10)
    driver.advance(2000)

    renderer.setStatus('thinking')
    driver.advance(2000, 8.333)
    const beforeThinking = ctx.frames.length
    driver.advance(40 * 8.333, 8.333)
    expect(ctx.frames.length - beforeThinking).toBe(20)

    renderer.setStatus('tool-calling')
    driver.advance(2000, 8.333)
    const beforeCalling = ctx.frames.length
    driver.advance(40 * 8.333, 8.333)
    expect(ctx.frames.length - beforeCalling).toBe(10)
  })

  it('状态视觉差异：thinking 粒子扩散、tool-calling 切到 U 字辉光、speaking 脉冲变化', () => {
    const { driver, renderer, last } = startRenderer()
    driver.advance(500)
    const idleSpread = maxRadiusFromCenter(last().dots)
    expect(last().strokes).toBe(0)

    renderer.setStatus('thinking')
    driver.advance(1500)
    expect(maxRadiusFromCenter(last().dots)).toBeGreaterThan(idleSpread + 2)
    expect(last().strokes).toBe(0)

    renderer.setStatus('tool-calling')
    driver.advance(1500)
    expect(last().strokes).toBe(2)

    renderer.setStatus('speaking')
    driver.advance(1500)
    expect(last().strokes).toBe(0)
  })

  it('poke 散开再聚拢且中途再戳平滑衔接不溢出；reactions 生效', () => {
    const { driver, renderer, last } = startRenderer()
    driver.advance(500)
    const restR = maxRadiusFromCenter(last().dots)

    renderer.poke()
    driver.advance(260)
    const peakR = maxRadiusFromCenter(last().dots)
    expect(peakR).toBeGreaterThan(restR + 2)
    expect(peakR).toBeLessThan(24)

    driver.advance(1800)
    expect(maxRadiusFromCenter(last().dots)).toBeCloseTo(restR, 0)

    renderer.trigger('frustrated')
    driver.advance(200)
    const dimmedMax = Math.max(...last().dots.map((d) => d.a))
    expect(dimmedMax).toBeLessThan(0.65)
  })

  it('setTint、resize 与 stop/start', () => {
    const { ctx, canvas, driver, renderer, last } = startRenderer()
    renderer.setTint([1, 0, 0])
    driver.advance(2000)
    expect(last().fillStyle).toBe('rgb(255,0,0)')

    renderer.stop()
    const stopped = ctx.frames.length
    driver.advance(160)
    expect(ctx.frames.length).toBe(stopped)

    renderer.resize(96)
    expect(canvas.width).toBe(96)

    renderer.setTint([0, 0, 1])
    expect(last().fillStyle).toBe('rgb(0,0,255)')
  })
})

describe('UAiOrb', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('挂载渲染 canvas 应用尺寸并响应 click（无 2d 上下文不崩）', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const onClick = vi.fn()
    const host = document.createElement('div')
    document.body.appendChild(host)

    const app = createApp({ render: () => h(UAiOrb, { size: 64, status: 'thinking', onClick }) })
    app.mount(host)
    await nextTick()

    const canvas = host.querySelector('canvas.u-ai-orb') as HTMLElement
    expect(canvas.style.width).toBe('64px')
    expect(canvas.style.height).toBe('64px')
    canvas.dispatchEvent(new Event('click'))
    expect(onClick).toHaveBeenCalledTimes(1)

    app.unmount()
    host.remove()
  })
})
