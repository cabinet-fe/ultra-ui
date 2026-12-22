// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick } from 'vue'

import UAiOrb from '../ai-orb.vue'
import { createOrbRenderer } from '../orb-renderer'
import type { AiOrbStatus } from '../types'

interface FrameRecord {
  dots: { x: number; y: number; r: number; a: number }[]
  glowStops: string[]
  glowDraws: number
  dotDraws: number
  strokes: number
  fillStyle: string
}

function createStub2D(options: { withDrawImage?: boolean } = {}) {
  const { withDrawImage = false } = options
  const frames: FrameRecord[] = []
  let cur: FrameRecord = {
    dots: [],
    glowStops: [],
    glowDraws: 0,
    dotDraws: 0,
    strokes: 0,
    fillStyle: ''
  }

  const ctx: Record<string, unknown> = {
    frames,
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    clearRect: () => {
      cur = { dots: [], glowStops: [], glowDraws: 0, dotDraws: 0, strokes: 0, fillStyle: '' }
      frames.push(cur)
    },
    createRadialGradient: () => ({
      addColorStop: (_offset: number, color: string) => cur.glowStops.push(color)
    }),
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: (x: number, y: number, r: number, _s: number, e: number) => {
      if (e > 6 && typeof ctx.fillStyle === 'string' && ctx.fillStyle.startsWith('rgb(')) {
        cur.fillStyle = ctx.fillStyle
        cur.dots.push({ x, y, r, a: ctx.globalAlpha as number })
      }
    },
    fill: () => {},
    stroke: () => {
      cur.strokes++
    }
  }

  if (withDrawImage) {
    ctx.drawImage = (_img: HTMLCanvasElement, x: number, y: number, w: number, h: number) => {
      const r = w * 0.5
      if (w > 12) {
        cur.glowDraws++
      } else {
        cur.dotDraws++
        cur.dots.push({ x: x + r, y: y + h * 0.5, r, a: ctx.globalAlpha as number })
      }
    }
  }

  return ctx as unknown as CanvasRenderingContext2D & { frames: FrameRecord[] }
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

function startRenderer(
  options: { size?: number; status?: AiOrbStatus; withDrawImage?: boolean } = {}
) {
  const ctx = createStub2D({ withDrawImage: options.withDrawImage })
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
    const alpha = Number(ctx.frames[0]!.glowStops[0]?.match(/,([\d.]+)\)$/)?.[1])
    expect(alpha).toBeGreaterThan(0)
    expect(alpha).toBeLessThan(0.15)
  })

  it('支持离屏精灵缓存：主循环走 drawImage，零逐帧 createRadialGradient 与 arc', () => {
    const offscreenGradients = vi.fn(() => ({ addColorStop: vi.fn() }))
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () =>
        ({
          fillStyle: '',
          createRadialGradient: offscreenGradients,
          beginPath: vi.fn(),
          arc: vi.fn(),
          fill: vi.fn()
        }) as unknown as CanvasRenderingContext2D
    )

    const { ctx, driver, last } = startRenderer({ withDrawImage: true })
    expect(offscreenGradients).toHaveBeenCalledTimes(2)
    expect(last().glowDraws).toBe(1)
    expect(last().dotDraws).toBeGreaterThan(30)
    expect(last().glowStops).toHaveLength(0)

    driver.advance(300, 16)
    // tint 与 px 未变，不重建离屏精灵
    expect(offscreenGradients).toHaveBeenCalledTimes(2)
    expect(ctx.frames.length).toBeGreaterThan(3)
  })

  it('限制帧率：安静时 30fps（30ms），活跃或过渡中 60fps（12ms 不在 60Hz 掉帧）', () => {
    const { ctx, driver, renderer } = startRenderer()

    // 60Hz 刷新（16.667ms）：安静态 30ms 门控每 2 帧画 1 次
    driver.advance(20 * 16.667, 16.667)
    expect(ctx.frames.length - 1).toBe(10)

    // 活跃态 12ms 门控：60Hz 抖动到 14ms 时依然不掉帧
    renderer.poke()
    const beforePoke = ctx.frames.length
    driver.advance(10 * 14, 14)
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

  it('poke 散开再聚拢且静止态 poke 不留脏状态；reactions 生效', () => {
    const { ctx, driver, renderer, last } = startRenderer()
    driver.advance(500)
    const restR = maxRadiusFromCenter(last().dots)

    renderer.poke()
    driver.advance(260)
    const peakR = maxRadiusFromCenter(last().dots)
    expect(peakR).toBeGreaterThan(restR + 2)
    expect(peakR).toBeLessThan(24)

    driver.advance(1800)
    expect(maxRadiusFromCenter(last().dots)).toBeCloseTo(restR, 0)

    // 静止态调用 poke 不触发重绘也不污染状态
    renderer.stop()
    const frameCount = ctx.frames.length
    renderer.poke()
    expect(ctx.frames.length).toBe(frameCount)

    renderer.start()
    renderer.trigger('frustrated')
    driver.advance(200)
    const dimmedMax = Math.max(...last().dots.map((d) => d.a))
    expect(dimmedMax).toBeLessThan(0.65)
  })

  it('setTint 拷贝数组不产生引用别名；resize 支持 DPR 变更与 stop/start', () => {
    const { ctx, canvas, driver, renderer, last } = startRenderer()
    const externalTint: [number, number, number] = [1, 0, 0]
    renderer.setTint(externalTint)
    externalTint[0] = 0
    driver.advance(2000)
    expect(last().fillStyle).toBe('rgb(255,0,0)')

    renderer.stop()
    const stopped = ctx.frames.length
    driver.advance(160)
    expect(ctx.frames.length).toBe(stopped)

    renderer.resize(96)
    expect(canvas.width).toBe(96)

    // 相同逻辑尺寸但 DPR 变化时仍需重建像素缓冲
    vi.stubGlobal('devicePixelRatio', 2)
    renderer.resize(96)
    expect(canvas.width).toBe(192)

    renderer.setTint([0, 0, 1])
    expect(last().fillStyle).toBe('rgb(0,0,255)')
  })
})

describe('UAiOrb', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('挂载渲染 canvas 应用尺寸、仅观察 documentElement、支持键盘 Enter/Space 交互', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const observedTargets: Node[] = []
    class StubMutationObserver {
      observe(target: Node) {
        observedTargets.push(target)
      }
      disconnect() {}
    }
    vi.stubGlobal('MutationObserver', StubMutationObserver)

    const onClick = vi.fn()
    const host = document.createElement('div')
    document.body.appendChild(host)

    const app = createApp({ render: () => h(UAiOrb, { size: 64, status: 'thinking', onClick }) })
    app.mount(host)
    await nextTick()

    const canvas = host.querySelector('canvas.u-ai-orb') as HTMLElement
    expect(canvas.style.width).toBe('64px')
    expect(canvas.style.height).toBe('64px')
    expect(canvas.getAttribute('role')).toBe('button')
    expect(canvas.getAttribute('tabindex')).toBe('0')
    expect(observedTargets).toEqual([document.documentElement])

    canvas.dispatchEvent(new Event('click'))
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }))
    expect(onClick).toHaveBeenCalledTimes(3)

    app.unmount()
    host.remove()
  })

  it('离屏状态下切换 prefers-reduced-motion 不会误启动 rAF', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      createStub2D() as unknown as CanvasRenderingContext2D
    )

    let motionListener: (() => void) | undefined
    const motionMql = {
      matches: true,
      addEventListener: (_: string, fn: () => void) => {
        motionListener = fn
      },
      removeEventListener: vi.fn()
    }
    vi.stubGlobal('matchMedia', (query: string) =>
      query.includes('prefers-reduced-motion')
        ? motionMql
        : { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }
    )

    let ioCallback: ((entries: { isIntersecting: boolean }[]) => void) | undefined
    class StubIO {
      constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
        ioCallback = cb
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', StubIO)
    const rafSpy = vi.fn(() => 1)
    vi.stubGlobal('requestAnimationFrame', rafSpy)
    vi.stubGlobal('cancelAnimationFrame', vi.fn())

    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp({ render: () => h(UAiOrb, { size: 48 }) })
    app.mount(host)
    await nextTick()

    // 标记为不可见后关闭 reduced-motion：不得启动 rAF
    ioCallback?.([{ isIntersecting: false }])
    motionMql.matches = false
    motionListener?.()
    expect(rafSpy).not.toHaveBeenCalled()

    app.unmount()
    host.remove()
  })
})
