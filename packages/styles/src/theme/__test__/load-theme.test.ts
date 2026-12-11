// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { currentTheme, glassEnabled, loadTheme } from '../load-theme'
import { cinemaScopeTheme, frostedAcrylicTheme, warmPaperTheme } from '../presets'

function getInjectedCss(): string {
  const adopted = [...document.adoptedStyleSheets]
    .flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText))
    .join('\n')
  const fallback = document.getElementById('ultra-ui-theme')?.textContent ?? ''
  return adopted || fallback
}

function createDeferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function hasMountedTransitionSheet(baseSheetCount: number): boolean {
  return (
    document.adoptedStyleSheets.length > baseSheetCount ||
    document.getElementById('ultra-ui-theme-transition') !== null
  )
}

describe('loadTheme', () => {
  const originalStartViewTransition = document.startViewTransition
  const originalAnimate = document.documentElement.animate
  const originalMatchMedia = window.matchMedia
  const originalInnerWidth = window.innerWidth
  const originalInnerHeight = window.innerHeight

  beforeEach(() => {
    loadTheme(warmPaperTheme, { glass: true, transition: false })
    currentTheme.value = undefined
    document.documentElement.removeAttribute('data-theme')
    document.documentElement.removeAttribute('data-glass')
    Object.defineProperty(window, 'innerWidth', { value: 1000, configurable: true })
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
    Object.defineProperty(window, 'matchMedia', {
      value: vi.fn().mockReturnValue({ matches: false }),
      configurable: true
    })
  })

  afterEach(() => {
    loadTheme(warmPaperTheme, { glass: true, transition: false })
    currentTheme.value = undefined
    document.documentElement.removeAttribute('data-theme')
    document.documentElement.removeAttribute('data-glass')
    document.startViewTransition = originalStartViewTransition
    document.documentElement.animate = originalAnimate
    Object.defineProperty(window, 'matchMedia', { value: originalMatchMedia, configurable: true })
    Object.defineProperty(window, 'innerWidth', { value: originalInnerWidth, configurable: true })
    Object.defineProperty(window, 'innerHeight', { value: originalInnerHeight, configurable: true })
    vi.restoreAllMocks()
  })

  it('skips view transition on initial load when currentTheme is undefined', () => {
    const startViewTransition = vi.fn()
    document.startViewTransition = startViewTransition

    loadTheme(warmPaperTheme)

    expect(startViewTransition).not.toHaveBeenCalled()
    expect(currentTheme.value).toBe(warmPaperTheme)
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('runs circular ripple view transition from viewport center on subsequent switch', async () => {
    loadTheme(warmPaperTheme)
    const baseSheetCount = document.adoptedStyleSheets.length
    const replaceSyncSpy = vi.spyOn(CSSStyleSheet.prototype, 'replaceSync')

    const ready = createDeferred()
    const finished = createDeferred()
    const animate = vi.fn()
    document.documentElement.animate = animate

    document.startViewTransition = vi.fn((cb) => {
      void Promise.resolve(cb())
      return {
        ready: ready.promise,
        finished: finished.promise,
        updateCallbackDone: Promise.resolve(),
        skipTransition: vi.fn()
      } as unknown as ViewTransition
    })

    loadTheme(cinemaScopeTheme)

    expect(document.startViewTransition).toHaveBeenCalledTimes(1)
    expect(hasMountedTransitionSheet(baseSheetCount)).toBe(true)
    expect(
      replaceSyncSpy.mock.calls.some(
        ([css]) =>
          css.includes('::view-transition-old(root)') && css.includes('::view-transition-new(root)')
      )
    ).toBe(true)

    await Promise.resolve()
    expect(currentTheme.value).toBe(cinemaScopeTheme)
    expect(document.documentElement.dataset.theme).toBe('dark')

    ready.resolve()
    await ready.promise
    await Promise.resolve()

    const expectedRadius = Math.hypot(500, 400)
    expect(animate).toHaveBeenCalledWith(
      { clipPath: ['circle(0px at 500px 400px)', `circle(${expectedRadius}px at 500px 400px)`] },
      {
        duration: 400,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        pseudoElement: '::view-transition-new(root)'
      }
    )

    finished.resolve()
    await finished.promise
    await Promise.resolve()
    expect(hasMountedTransitionSheet(baseSheetCount)).toBe(false)
  })

  it('falls back synchronously when transition is false, startViewTransition is missing, or reduced-motion is active', () => {
    loadTheme(warmPaperTheme)

    const startViewTransition = vi.fn()
    document.startViewTransition = startViewTransition

    loadTheme(cinemaScopeTheme, false)
    expect(startViewTransition).not.toHaveBeenCalled()
    expect(currentTheme.value).toBe(cinemaScopeTheme)

    Object.defineProperty(document, 'startViewTransition', { value: undefined, configurable: true })
    loadTheme(warmPaperTheme)
    expect(currentTheme.value).toBe(warmPaperTheme)
    expect(document.documentElement.dataset.theme).toBe('light')

    document.startViewTransition = startViewTransition
    Object.defineProperty(window, 'matchMedia', {
      value: vi.fn().mockReturnValue({ matches: true }),
      configurable: true
    })
    loadTheme(cinemaScopeTheme)
    expect(startViewTransition).not.toHaveBeenCalled()
    expect(currentTheme.value).toBe(cinemaScopeTheme)

    Object.defineProperty(window, 'matchMedia', { value: undefined, configurable: true })
    expect(() => loadTheme(warmPaperTheme, false)).not.toThrow()
    expect(currentTheme.value).toBe(warmPaperTheme)
  })

  it('keeps transition style mounted until the latest rapid transition finishes', async () => {
    loadTheme(warmPaperTheme)
    const baseSheetCount = document.adoptedStyleSheets.length

    const firstReady = createDeferred()
    const firstFinished = createDeferred()
    const secondReady = createDeferred()
    const secondFinished = createDeferred()
    const animate = vi.fn()
    document.documentElement.animate = animate

    let callCount = 0
    document.startViewTransition = vi.fn((cb) => {
      callCount += 1
      void Promise.resolve(cb())
      if (callCount === 1) {
        return {
          ready: firstReady.promise,
          finished: firstFinished.promise,
          updateCallbackDone: Promise.resolve(),
          skipTransition: vi.fn()
        } as unknown as ViewTransition
      }
      return {
        ready: secondReady.promise,
        finished: secondFinished.promise,
        updateCallbackDone: Promise.resolve(),
        skipTransition: vi.fn()
      } as unknown as ViewTransition
    })

    loadTheme(cinemaScopeTheme)
    loadTheme(warmPaperTheme)

    firstReady.resolve()
    firstFinished.resolve()
    await firstReady.promise
    await firstFinished.promise
    await Promise.resolve()

    expect(animate).not.toHaveBeenCalled()
    expect(hasMountedTransitionSheet(baseSheetCount)).toBe(true)

    secondReady.resolve()
    await secondReady.promise
    await Promise.resolve()
    expect(animate).toHaveBeenCalledTimes(1)

    secondFinished.resolve()
    await secondFinished.promise
    await Promise.resolve()
    expect(hasMountedTransitionSheet(baseSheetCount)).toBe(false)
  })

  it('controls global glass switch via loadTheme options without mutating theme data and persists across switches', () => {
    // 默认开启：磨砂亚克力主题自带玻璃滤镜与自定义半透明表面，同时保持 bg.color 实底
    loadTheme(frostedAcrylicTheme)
    expect(glassEnabled.value).toBe(true)
    expect(document.documentElement.dataset.glass).toBe('on')
    expect(getInjectedCss()).toContain('--u-bg-color-top: #FFFFFF')
    expect(getInjectedCss()).toContain('--u-bg-color-middle: #F3F6FA')
    expect(getInjectedCss()).toContain('--u-bg-filter: blur(18px) saturate(160%)')
    expect(getInjectedCss()).toContain('--u-bg-surface-top: rgba(255, 255, 255, 0.68)')
    expect(getInjectedCss()).toContain('--u-bg-surface-middle: rgba(243, 246, 250, 0.46)')

    // 磨砂亚克力关闭全局毛玻璃：表面回落实底 var(--u-bg-color-*)，不再残留半透明
    loadTheme(frostedAcrylicTheme, { glass: false, transition: false })
    expect(glassEnabled.value).toBe(false)
    expect(document.documentElement.dataset.glass).toBe('off')
    expect(getInjectedCss()).toContain('--u-bg-filter: none')
    expect(getInjectedCss()).toContain('--u-bg-surface-top: var(--u-bg-color-top)')
    expect(getInjectedCss()).toContain('--u-bg-surface-middle: var(--u-bg-color-middle)')
    expect(getInjectedCss()).toContain('--u-nav-bg-surface: var(--u-nav-bg-color)')

    // 切其他主题仍保持关闭且不篡改主题数据
    loadTheme(warmPaperTheme, { glass: false, transition: false })
    expect(glassEnabled.value).toBe(false)
    expect(document.documentElement.dataset.glass).toBe('off')
    expect(warmPaperTheme.theme.bg.filter).toEqual({
      blur: 'blur(12px)',
      saturate: 'saturate(150%)'
    })
    const offCss = getInjectedCss()
    expect(offCss).toContain('--u-bg-filter: none')
    expect(offCss).toContain('--u-bg-surface-top: var(--u-bg-color-top)')
    expect(offCss).toContain('--u-nav-bg-surface: var(--u-nav-bg-color)')

    // 记忆语义：切暗色主题未传 glass，以及主题实例原地 render()，均保持关闭
    loadTheme(cinemaScopeTheme, false)
    expect(glassEnabled.value).toBe(false)
    expect(document.documentElement.dataset.glass).toBe('off')
    expect(getInjectedCss()).toContain('--u-bg-surface-top: var(--u-bg-color-top)')

    cinemaScopeTheme.render()
    expect(document.documentElement.dataset.glass).toBe('off')
    expect(getInjectedCss()).toContain('--u-bg-filter: none')

    // 显式重新开启
    loadTheme(frostedAcrylicTheme, { glass: true, transition: false })
    expect(glassEnabled.value).toBe(true)
    expect(document.documentElement.dataset.glass).toBe('on')
    expect(getInjectedCss()).toContain('--u-bg-filter: blur(18px) saturate(160%)')
  })
})
