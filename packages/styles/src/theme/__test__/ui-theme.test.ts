// @vitest-environment happy-dom

import { describe, expect, it, vi } from 'vite-plus/test'

import { themePresets } from '../catalog'
import { navSidebarTokens, navSurfaceTokens, navSurfaceTone } from '../component-css-vars'
import { contrastRatio } from '../contrast'
import { fontLoaders } from '../font-loaders'
import { colorToRgbString, mixColor, parseColorToRgb } from '../helper'
import {
  cinemaScopeTheme,
  dopaminePopTheme,
  editorialBroadsheetTheme,
  frostedAcrylicTheme,
  lightTheme,
  milkySoftTheme,
  warmPaperTheme
} from '../presets'
import { UITheme } from '../ui-theme'

const ALL_PRESETS = themePresets.map(({ theme }) => theme)
const STYLED_PRESETS = themePresets.filter(({ value, theme }) => value !== theme.series)

const EXPECTED_RGB_VARS = [
  '--u-color-primary-rgb',
  '--u-color-success-rgb',
  '--u-color-warning-rgb',
  '--u-color-danger-rgb',
  '--u-color-info-rgb',
  '--u-text-color-title-rgb',
  '--u-text-color-main-rgb',
  '--u-text-color-second-rgb',
  '--u-text-color-assist-rgb',
  '--u-text-color-white-rgb',
  '--u-bg-color-top-rgb',
  '--u-bg-color-bottom-rgb',
  '--u-bg-color-black-rgb',
  '--u-border-color-rgb',
  '--u-shadow-color-rgb'
]

function readInjectedCss(): string {
  const adopted = [...document.adoptedStyleSheets]
    .flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText))
    .join('\n')
  const fallback = document.getElementById('ultra-ui-theme')?.textContent ?? ''
  return adopted || fallback
}

describe('UITheme', () => {
  it('themeToDeclarationList emits only --u-prefixed custom properties and keeps html vars <= 110', () => {
    for (const preset of ALL_PRESETS) {
      const themeDecls = preset.themeToDeclarationList(preset.theme)
      const navDecls = preset.navSidebarDecls(preset.theme)
      const uniqueNames = new Set<string>()

      for (const d of [...themeDecls, ...navDecls]) {
        const name = d.split(':')[0]?.trim()
        if (!name) continue
        expect(name.startsWith('--u-')).toBe(true)
        expect(d).not.toContain('NaN')
        expect(name).not.toMatch(/-a-\d+$/)
        expect(name).not.toMatch(/-(?:light|dark)-\d+$/)
        expect(name).not.toMatch(/^--u-bg-color-.*-alpha$/)
        uniqueNames.add(name)
      }

      expect(uniqueNames.size).toBeLessThanOrEqual(110)
    }

    const lightNames = new Set(
      [
        ...warmPaperTheme.themeToDeclarationList(warmPaperTheme.theme),
        ...warmPaperTheme.navSidebarDecls(warmPaperTheme.theme)
      ].map((d) => d.split(':')[0]!.trim())
    )
    expect(lightNames.size).toBeLessThanOrEqual(110)
  })

  it('emits all 15 RGB triplet vars for every preset including rgba shadows', () => {
    for (const preset of ALL_PRESETS) {
      const decls = preset.themeToDeclarationList(preset.theme)
      const map = new Map(decls.map((d) => [d.split(':')[0]!.trim(), d.split(':')[1]!.trim()]))
      for (const rgbVar of EXPECTED_RGB_VARS) {
        expect(map.get(rgbVar)).toMatch(/^\d{1,3},\s*\d{1,3},\s*\d{1,3}$/)
      }
    }
  })

  it('color helpers parse hex and rgb/rgba safely without NaN', () => {
    expect(parseColorToRgb('#fff')).toEqual([255, 255, 255])
    expect(parseColorToRgb('#2563eb')).toEqual([37, 99, 235])
    expect(parseColorToRgb('#00000014')).toEqual([0, 0, 0])
    expect(parseColorToRgb('rgba(24, 20, 72, 0.08)')).toEqual([24, 20, 72])
    expect(parseColorToRgb('rgb(15 23 42 / 0.5)')).toEqual([15, 23, 42])
    expect(parseColorToRgb('invalid')).toBeNull()
    expect(colorToRgbString('hsl(0, 0%, 50%)')).toBeNull()
    expect(mixColor('invalid', '#ffffff', 0.3)).toBe('invalid')
  })

  it('render writes data-theme from theme series', () => {
    if (typeof document === 'undefined') return
    const el = document.documentElement
    cinemaScopeTheme.render()
    expect(el.dataset.theme).toBe('dark')
    warmPaperTheme.render()
    expect(el.dataset.theme).toBe('light')
  })

  it('keeps stable unique preset ids and inherits the base series', () => {
    expect(new Set(themePresets.map(({ value }) => value)).size).toBe(themePresets.length)
    expect(themePresets.find(({ value }) => value === 'light')?.theme.series).toBe('light')
    expect(themePresets.find(({ value }) => value === 'dark')?.theme.series).toBe('dark')
    expect(warmPaperTheme.new({}).series).toBe('light')
    expect(warmPaperTheme.new({}, { series: 'dark' }).series).toBe('dark')
  })

  it.each(themePresets)('$value 实心按钮常态、悬停态对比度均不低于 4.5', ({ theme: preset }) => {
    const theme = preset.theme
    const dark = preset.series === 'dark'
    const vars = new Map(
      preset.themeToDeclarationList(theme).map((line) => {
        const [key, value] = line.split(': ')
        return [key!, value!] as const
      })
    )
    function resolve(value: string): string {
      return value.replace(/^var\((--u-[\w-]+)\)$/, (_, key) => vars.get(key)!)
    }
    for (const tone of ['primary', 'success', 'warning', 'danger', 'info'] as const) {
      const prefix = '--u-button-' + tone
      const ink = resolve(vars.get(prefix + '-text-color') ?? vars.get('--u-color-on-primary')!)
      const bg = theme.color[tone]
      const hoverInk = resolve(vars.get(prefix + '-hover-color') ?? ink)
      const overlay = vars.get(prefix + '-hover-overlay')
      const lighten = overlay ? overlay.includes('--u-text-color-white-rgb') : dark
      const hoverBg = mixColor(
        resolve(vars.get(prefix + '-hover-bg') ?? bg),
        lighten ? theme['text-color'].white : theme.bg.color.black,
        lighten ? 0.1 : 0.08
      )
      expect(contrastRatio(ink, bg), tone).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(hoverInk, hoverBg), tone + ' hover').toBeGreaterThanOrEqual(4.5)
    }
  })

  it('悬停叠色不应让显式深色文字失去对比度', () => {
    const theme = lightTheme.new({
      color: { success: '#1D8A4E' },
      button: { 'success-text-color': 'var(--u-bg-color-black)' }
    })
    const decls = theme.themeToDeclarationList(theme.theme)
    expect(decls).toContain('--u-button-success-text-color: var(--u-bg-color-black)')
    expect(decls.find((line) => line.startsWith('--u-button-success-hover-overlay:'))).toContain(
      '--u-text-color-white-rgb'
    )
    const custom = theme.new({ button: { 'success-hover-overlay': 'none' } })
    expect(custom.themeToDeclarationList(custom.theme)).toContain(
      '--u-button-success-hover-overlay: none'
    )
  })

  it('派生主题尊重显式前景和无法静态解析的颜色', () => {
    expect(contrastRatio('#000', '#fff')).toBe(21)
    expect(contrastRatio('#0008', '#fff')).toBeUndefined()
    const custom = lightTheme.new({
      color: { primary: '#fff', onPrimary: '#ddd', success: '#fff', info: 'var(--brand)' },
      button: { 'success-text-color': '#ccc' }
    })
    const decls = custom.themeToDeclarationList(custom.theme)
    expect(decls).toContain('--u-color-on-primary: #ddd')
    expect(decls).toContain('--u-button-success-text-color: #ccc')
    expect(decls.some((line) => line.startsWith('--u-button-info-text-color:'))).toBe(false)
    const auto = lightTheme.new({ color: { primary: 'rgb(255 255 255)' } })
    expect(auto.themeToDeclarationList(auto.theme)).toContain(
      '--u-color-on-primary: var(--u-bg-color-black)'
    )
  })

  it('new() does not mutate caller customTheme object', () => {
    const input = { color: { primary: '#123456', onPrimary: '' }, nav: { 'bg-color': '' } }
    const snapshot = JSON.parse(JSON.stringify(input))
    const derived = warmPaperTheme.new(input)
    expect(input).toEqual(snapshot)
    expect(derived.theme.color.primary).toBe('#123456')
    expect(derived.theme.color.onPrimary).toBe(warmPaperTheme.theme.color.onPrimary)
  })

  it('keeps per-theme fonts, weights and rounded control overrides', () => {
    for (const { theme: preset } of STYLED_PRESETS) {
      const decls = preset.themeToDeclarationList(preset.theme)
      const map = new Map(decls.map((d) => [d.split(':')[0]!.trim(), d.split(':')[1]!.trim()]))
      expect(map.get('--u-font-family')).toBeTruthy()
      expect(map.get('--u-font-family-display')).toBeTruthy()
      expect(map.get('--u-font-family-label')).toBeTruthy()
      expect(map.get('--u-font-weight-title')).toMatch(/^\d+$/)
      expect(map.get('--u-font-weight-body')).toMatch(/^\d+$/)
    }

    const warmPaper = warmPaperTheme.themeToDeclarationList(warmPaperTheme.theme)
    expect(warmPaper).toContain(
      "--u-font-family-display: 'Instrument Serif', 'Noto Serif SC Variable', serif"
    )
    expect(warmPaper).toContain('--u-button-radius: 999px')
    expect(warmPaper).toContain('--u-card-radius: 12px')
    expect(warmPaper).toContain('--u-card-padding-default: 14px')

    const broadsheet = editorialBroadsheetTheme.themeToDeclarationList(
      editorialBroadsheetTheme.theme
    )
    expect(broadsheet).toContain('--u-button-radius: 0px')
    expect(broadsheet).toContain('--u-card-radius: 0px')
  })

  it('non-hex bg skips alpha surface without NaN and preset special tokens emit properly', () => {
    const rgbaTheme = warmPaperTheme.new({ bg: { color: { top: 'rgba(15, 23, 42, 0.75)' } } })
    const rgbaDecls = rgbaTheme.themeToDeclarationList(rgbaTheme.theme)
    expect(rgbaDecls.some((d) => d.includes('NaN'))).toBe(false)
    expect(rgbaDecls).toContain('--u-bg-color-top-rgb: 15, 23, 42')
    expect(rgbaDecls).toContain('--u-bg-surface-top: var(--u-bg-color-top)')

    const dopamineDecls = dopaminePopTheme.themeToDeclarationList(dopaminePopTheme.theme)
    expect(dopamineDecls).toContain('--u-shadow-emboss: 3px 3px 0 #18141E')

    const frostedDecls = frostedAcrylicTheme.themeToDeclarationList(frostedAcrylicTheme.theme)
    expect(frostedDecls).toContain('--u-bg-filter: blur(18px) saturate(160%)')
    expect(frostedDecls).toContain('--u-border-color: rgb(22 33 43 / 0.1)')
    expect(frostedDecls).toContain('--u-border-muted-color: rgb(22 33 43 / 0.18)')
    expect(frostedDecls.some((d) => d.startsWith('--u-table-stripe-bg:'))).toBe(false)
  })

  it('derives subtle opaque row-stripe and row-hover surfaces for every preset and edge cases', () => {
    for (const preset of ALL_PRESETS) {
      const decls = preset.themeToDeclarationList(preset.theme)
      const map = new Map(decls.map((d) => [d.split(':')[0]!.trim(), d.split(':')[1]!.trim()]))
      const topRgb = parseColorToRgb(preset.theme.bg.color.top)!
      const stripe = map.get('--u-bg-color-row-stripe')!
      const hover = map.get('--u-bg-color-row-hover')!

      expect(stripe).toMatch(/^#[0-9a-f]{6}$/)
      expect(hover).toMatch(/^#[0-9a-f]{6}$/)

      const stripeRgb = parseColorToRgb(stripe)!
      const hoverRgb = parseColorToRgb(hover)!
      const stripeDist = Math.hypot(
        stripeRgb[0] - topRgb[0],
        stripeRgb[1] - topRgb[1],
        stripeRgb[2] - topRgb[2]
      )
      const hoverDist = Math.hypot(
        hoverRgb[0] - topRgb[0],
        hoverRgb[1] - topRgb[1],
        hoverRgb[2] - topRgb[2]
      )

      const maxStripe = preset.series === 'dark' ? 10 : 13
      const maxHover = preset.series === 'dark' ? 20 : 23
      expect(stripeDist).toBeGreaterThanOrEqual(5)
      expect(stripeDist).toBeLessThanOrEqual(maxStripe)
      expect(hoverDist).toBeGreaterThan(stripeDist)
      expect(hoverDist).toBeLessThanOrEqual(maxHover)
    }

    // hover 与 top 同色时自动回退朝文字色微混，仍产出可区分的不透明色
    const flatHover = lightTheme.new({ bg: { color: { top: '#ffffff', hover: '#ffffff' } } })
    const flatMap = new Map(
      flatHover
        .themeToDeclarationList(flatHover.theme)
        .map((d) => [d.split(':')[0]!.trim(), d.split(':')[1]!.trim()])
    )
    expect(flatMap.get('--u-bg-color-row-stripe')).toMatch(/^#[0-9a-f]{6}$/)
    expect(flatMap.get('--u-bg-color-row-hover')).toMatch(/^#[0-9a-f]{6}$/)
    expect(flatMap.get('--u-bg-color-row-stripe')).not.toBe('#ffffff')
    expect(flatMap.get('--u-bg-color-row-hover')).not.toBe(flatMap.get('--u-bg-color-row-stripe'))

    // top 不可解析时安全回退到基础语义变量
    const unparseable = lightTheme.new({ bg: { color: { top: 'var(--custom-top)' } } })
    const unparseableDecls = unparseable.themeToDeclarationList(unparseable.theme)
    expect(unparseableDecls).toContain('--u-bg-color-row-stripe: var(--u-bg-color-middle)')
    expect(unparseableDecls).toContain('--u-bg-color-row-hover: var(--u-bg-color-hover)')
  })

  it('emits semantic, elevation, and motion tokens while omitting unused breakpoint/filter/shadow sub-keys', () => {
    const decls = warmPaperTheme.themeToDeclarationList(warmPaperTheme.theme)
    expect(decls.some((d) => d.startsWith('--u-shadow:'))).toBe(true)
    expect(decls.some((d) => d.startsWith('--u-shadow-sm:'))).toBe(true)
    expect(decls.some((d) => d.startsWith('--u-shadow-lg:'))).toBe(true)
    expect(decls.some((d) => d.startsWith('--u-transition-fast:'))).toBe(true)
    expect(decls.some((d) => d.startsWith('--u-transition-ease-out:'))).toBe(true)
    expect(decls.some((d) => d.startsWith('--u-focus-ring:'))).toBe(true)
    expect(decls.some((d) => d.startsWith('--u-focus-ring-danger:'))).toBe(true)
    expect(decls.some((d) => d.startsWith('--u-color-on-primary:'))).toBe(true)
    expect(decls.some((d) => d.startsWith('--u-color-primary-text:'))).toBe(true)
    expect(decls).toContain('--u-bg-color-selected: #ebf2fc')
    expect(decls).toContain('--u-bg-color-option-hover: var(--u-bg-color-hover)')
    expect(decls).toContain('--u-bg-color-option-selected: rgba(var(--u-color-primary-rgb), 0.16)')
    expect(decls).toContain('--u-alpha-subtle: 0.1')

    const darkDecls = cinemaScopeTheme.themeToDeclarationList(cinemaScopeTheme.theme)
    expect(darkDecls).toContain(
      '--u-bg-color-option-hover: rgba(var(--u-text-color-title-rgb), 0.16)'
    )
    expect(darkDecls).toContain(
      '--u-bg-color-option-selected: rgba(var(--u-color-primary-rgb), 0.22)'
    )
    expect(darkDecls).toContain('--u-alpha-subtle: 0.16')

    expect(decls.some((d) => d.startsWith('--u-breakpoint-'))).toBe(false)
    expect(decls.some((d) => d.startsWith('--u-bg-filter-'))).toBe(false)
    expect(decls.some((d) => /^--u-shadow-(?:x|y|blur|spread):/.test(d))).toBe(false)
  })

  it('emits focus rings using rgba(var(--u-*-rgb)) in rendered CSS for light and dark series', () => {
    const lightDecls = warmPaperTheme.themeToDeclarationList(warmPaperTheme.theme)
    const darkDecls = cinemaScopeTheme.themeToDeclarationList(cinemaScopeTheme.theme)
    expect(lightDecls).toContain('--u-focus-ring: 0 0 0 3px rgba(var(--u-color-primary-rgb), 0.28)')
    expect(darkDecls).toContain('--u-focus-ring: 0 0 0 3px rgba(var(--u-color-primary-rgb), 0.35)')
    expect(lightDecls).toContain(
      '--u-focus-ring-danger: 0 0 0 3px rgba(var(--u-color-danger-rgb), 0.28)'
    )
    expect(darkDecls).toContain(
      '--u-focus-ring-danger: 0 0 0 3px rgba(var(--u-color-danger-rgb), 0.35)'
    )
  })

  it('does not pre-inject component defaults into html, but emits explicit component overrides on demand', () => {
    if (typeof document === 'undefined') return
    try {
      warmPaperTheme.render()
      const baseCss = readInjectedCss()
      expect(baseCss).not.toContain('--u-table-header-bg:')
      expect(baseCss).not.toContain('--u-button-primary-plain-bg:')

      const customDark = cinemaScopeTheme.new({ table: { 'checked-bg': '#334155' } })
      customDark.render()
      const customCss = readInjectedCss()
      expect(customCss).toContain('--u-table-checked-bg: #334155')
      expect(customCss).toContain('--u-bg-color-selected: #262f3d')
    } finally {
      warmPaperTheme.render()
    }
  })

  it('nav sidebar follows each preset default variant', () => {
    const warmPaperDecls = warmPaperTheme.navSidebarDecls(warmPaperTheme.theme)
    expect(warmPaperDecls).toContain('--u-nav-bg-color: var(--u-bg-color-middle)')
    expect(warmPaperDecls).toContain('--u-nav-color: var(--u-text-color-title)')

    const dopamineDecls = dopaminePopTheme.navSidebarDecls(dopaminePopTheme.theme)
    expect(dopamineDecls).toContain('--u-nav-bg-color: var(--u-text-color-title)')
    expect(dopamineDecls).toContain('--u-nav-color: rgba(255, 255, 255, 0.72)')

    const cinemaDecls = cinemaScopeTheme.navSidebarDecls(cinemaScopeTheme.theme)
    expect(cinemaDecls).toContain('--u-nav-bg-color: var(--u-bg-color-middle)')
    expect(cinemaDecls).toContain('--u-nav-color: var(--u-text-color-main)')
  })

  it('nav variant light switches to light sidebar tokens', () => {
    const t = warmPaperTheme.new({ nav: { variant: 'light' } })
    const decls = t.navSidebarDecls(t.theme)
    expect(decls).toContain('--u-nav-bg-color: var(--u-bg-color-middle)')
    expect(decls).toContain('--u-nav-color: var(--u-text-color-title)')
  })

  it('theme.nav overrides are appended after variant defaults and win', () => {
    const t = warmPaperTheme.new({ nav: { 'bg-color': '#123456' } })
    const decls = t.navSidebarDecls(t.theme)
    const bgDecls = decls.filter((d) => d.startsWith('--u-nav-bg-color:'))
    expect(bgDecls.length).toBe(2)
    expect(bgDecls[1]).toBe('--u-nav-bg-color: #123456')
  })

  it('renderBase skips the nav subtree (handled by navSidebarDecls)', () => {
    const decls = dopaminePopTheme.themeToDeclarationList(dopaminePopTheme.theme)
    expect(decls.some((d) => d.startsWith('--u-nav-'))).toBe(false)
  })

  it('nav.variants overrides apply only to their own variant', () => {
    const t = warmPaperTheme.new({ nav: { variants: { dark: { 'bg-color': '#334455' } } } })
    const lightDecls = t.navSidebarDecls(t.theme)
    expect(lightDecls).toContain('--u-nav-bg-color: var(--u-bg-color-middle)')
    expect(lightDecls).not.toContain('--u-nav-bg-color: #334455')
    const darkDecls = t.navSidebarDecls(t.theme, 'dark')
    expect(darkDecls).toContain('--u-nav-bg-color: #334455')
  })

  it('nav top-level overrides still apply to every variant and lose to variants', () => {
    const t = warmPaperTheme.new({
      nav: { 'hover-bg': '#111111', variants: { dark: { 'hover-bg': '#222222' } } }
    })
    expect(t.navSidebarDecls(t.theme)).toContain('--u-nav-hover-bg: #111111')
    const darkDecls = t.navSidebarDecls(t.theme, 'dark')
    expect(darkDecls).toContain('--u-nav-hover-bg: #111111')
    expect(darkDecls).toContain('--u-nav-hover-bg: #222222')
  })

  it('withNavVariant derives a theme with the requested menu variant', () => {
    const darkVariant = dopaminePopTheme.withNavVariant('light')
    const lightDecls = darkVariant.navSidebarDecls(darkVariant.theme)
    expect(lightDecls).toContain('--u-nav-bg-color: var(--u-bg-color-middle)')
    expect(lightDecls.some((d) => d.startsWith('--u-nav-active-color: #'))).toBe(true)
    const warmPaperDark = warmPaperTheme.withNavVariant('dark')
    expect(warmPaperDark.navSidebarDecls(warmPaperDark.theme)).toContain(
      '--u-nav-bg-color: var(--u-text-color-title)'
    )
  })

  it('nav surface tone reflects the real surface luminance', () => {
    expect(navSurfaceTone('light', 'dark')).toBe('dark')
    expect(navSurfaceTone('light', 'light')).toBe('light')
    expect(navSurfaceTone('dark', 'dark')).toBe('dark')
    expect(navSurfaceTone('dark', 'light')).toBe('dark')
  })

  it('nav tokens carry core surface tokens while navSurfaceTokens exposes full set', () => {
    const lightDarkNav = navSidebarTokens('light', 'dark')
    expect(lightDarkNav['--u-nav-surface-hairline']).toBe('rgba(255, 255, 255, 0.07)')
    expect(lightDarkNav['--u-nav-surface-chip-bg']).toBeUndefined()

    expect(navSidebarTokens('light', 'light')['--u-nav-surface-hairline']).toBe(
      'var(--u-border-color)'
    )
    expect(navSidebarTokens('dark', 'light')['--u-nav-surface-hairline']).toBe(
      'rgba(255, 255, 255, 0.07)'
    )
    expect(navSurfaceTokens('light', 'light')['--u-nav-surface-accent']).toBe(
      'var(--u-color-primary)'
    )
    expect(navSurfaceTokens('dark', 'dark')['--u-nav-surface-chip-bg']).toBeDefined()
  })

  it('render emits container-level variant rules only for active series', () => {
    if (typeof document === 'undefined') return
    warmPaperTheme.render()
    const lightCss = readInjectedCss()
    expect(lightCss).toContain('html[data-theme="light"] [data-nav-variant="dark"]')
    expect(lightCss).toContain('html[data-theme="light"] [data-nav-variant="light"]')
    expect(lightCss).not.toContain('html[data-theme="dark"]')
    expect(document.documentElement.dataset.navSurface).toBe('light')

    cinemaScopeTheme.render()
    const darkCss = readInjectedCss()
    expect(darkCss).toContain('html[data-theme="dark"] [data-nav-variant="dark"]')
    expect(darkCss).toContain('html[data-theme="dark"] [data-nav-variant="light"]')
    expect(darkCss).not.toContain('html[data-theme="light"]')
    expect(document.documentElement.dataset.navSurface).toBe('dark')
  })

  it('navSidebarColors resolves concrete colors for theme previews', () => {
    const warmPaperColors = warmPaperTheme.navSidebarColors()
    expect(warmPaperColors['bg-color']).toBe('#F3EDE3')
    expect(warmPaperColors['color']).toBe('#2C231D')
    expect(warmPaperColors['surface-hairline']).toBe('#E2D7C5')

    const warmPaperDark = warmPaperTheme.navSidebarColors('dark')
    expect(warmPaperDark['bg-color']).toBe('#2C231D')
    expect(warmPaperDark['color']).toBe('rgba(255, 255, 255, 0.72)')

    expect(cinemaScopeTheme.navSidebarColors()['bg-color']).toBe('#181E26')
    expect(milkySoftTheme.navSidebarColors()['bg-color']).toBe('#F4EAE5')
  })

  it('glass surface tokens track bg.filter and series opacity', () => {
    for (const inactive of [
      warmPaperTheme.new({ bg: { filter: { blur: 'none', saturate: 'none' } } }),
      warmPaperTheme.new({ bg: { filter: { blur: 'blur(0px)', saturate: 'saturate(180%)' } } })
    ]) {
      const decls = inactive.themeToDeclarationList(inactive.theme)
      expect(decls).toContain('--u-bg-filter: none')
      expect(decls).toContain('--u-bg-surface-top: var(--u-bg-color-top)')
      expect(decls).toContain('--u-bg-surface-middle: var(--u-bg-color-middle)')
      expect(inactive.navSidebarDecls(inactive.theme)).toContain(
        '--u-nav-bg-surface: var(--u-nav-bg-color)'
      )
    }

    const frostedDecls = frostedAcrylicTheme.themeToDeclarationList(frostedAcrylicTheme.theme)
    expect(frostedDecls).toContain('--u-bg-color-top: #FFFFFF')
    expect(frostedDecls).toContain('--u-bg-color-middle: #F3F6FA')
    expect(frostedDecls).toContain('--u-bg-filter: blur(18px) saturate(160%)')
    expect(frostedDecls).toContain('--u-bg-surface-top: rgba(255, 255, 255, 0.68)')
    expect(frostedDecls).toContain('--u-bg-surface-middle: rgba(243, 246, 250, 0.46)')
    expect(frostedDecls.some((d) => d.startsWith('--u-bg-surface-alpha-'))).toBe(false)
    expect(frostedAcrylicTheme.navSidebarDecls(frostedAcrylicTheme.theme)).toContain(
      '--u-nav-bg-surface: rgba(243, 246, 250, 0.46)'
    )
    expect(frostedAcrylicTheme.navSidebarColors()['bg-color']).toBe('#F3F6FA')

    // 派生主题修改 bg.color 时，毛玻璃表面与侧栏表面随新颜色与 surfaceAlpha 自动联动
    const frostedTinted = frostedAcrylicTheme.new({
      bg: { color: { top: '#FFF8E1', middle: '#F5EFE0' } }
    })
    const frostedTintedDecls = frostedTinted.themeToDeclarationList(frostedTinted.theme)
    expect(frostedTintedDecls).toContain('--u-bg-surface-top: rgba(255, 248, 225, 0.68)')
    expect(frostedTintedDecls).toContain('--u-bg-surface-middle: rgba(245, 239, 224, 0.46)')
    expect(frostedTinted.navSidebarDecls(frostedTinted.theme)).toContain(
      '--u-nav-bg-surface: rgba(245, 239, 224, 0.46)'
    )

    const frostedNoGlass = frostedAcrylicTheme.new({
      bg: { filter: { blur: 'none', saturate: 'none' } }
    })
    const frostedNoGlassDecls = frostedNoGlass.themeToDeclarationList(frostedNoGlass.theme)
    expect(frostedNoGlassDecls).toContain('--u-bg-filter: none')
    expect(frostedNoGlassDecls).toContain('--u-bg-surface-top: var(--u-bg-color-top)')
    expect(frostedNoGlassDecls).toContain('--u-bg-surface-middle: var(--u-bg-color-middle)')
    expect(frostedNoGlass.navSidebarDecls(frostedNoGlass.theme)).toContain(
      '--u-nav-bg-surface: var(--u-nav-bg-color)'
    )

    // 所有内置预设的 bg.color.top / middle 必须是实色，避免非毛玻璃面板/组件意外变半透明
    for (const preset of ALL_PRESETS) {
      expect(preset.theme.bg.color.top).toMatch(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)
      expect(preset.theme.bg.color.middle).toMatch(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)
    }

    const rgbaGlass = warmPaperTheme.new({
      bg: {
        color: { top: 'rgba(15, 23, 42, 0.75)' },
        filter: { blur: 'blur(16px)', saturate: 'saturate(180%)' }
      }
    })
    const rgbaGlassDecls = rgbaGlass.themeToDeclarationList(rgbaGlass.theme)
    expect(rgbaGlassDecls).toContain('--u-bg-surface-top: var(--u-bg-color-top)')
    expect(rgbaGlassDecls.some((d) => d.includes('NaN'))).toBe(false)

    const rgbaNoGlass = warmPaperTheme.new({
      bg: { color: { top: 'rgba(15, 23, 42, 0.75)' }, filter: { blur: 'none', saturate: 'none' } }
    })
    expect(rgbaNoGlass.themeToDeclarationList(rgbaNoGlass.theme)).toContain(
      '--u-bg-surface-top: rgb(var(--u-bg-color-top-rgb))'
    )
  })

  it('presets emit no button default overrides by default', () => {
    for (const preset of ALL_PRESETS) {
      expect(
        preset
          .themeToDeclarationList(preset.theme)
          .some((d) => d.startsWith('--u-button-default-bg:'))
      ).toBe(false)
    }
  })

  it('派生主题按当前字体栈加载本地字体，重复字族只加载一次', () => {
    const cinzel = vi.spyOn(fontLoaders, 'Cinzel Variable').mockResolvedValue(undefined)
    const fraunces = vi.spyOn(fontLoaders, 'Fraunces Variable').mockResolvedValue(undefined)
    const manrope = vi.spyOn(fontLoaders, 'Manrope Variable').mockResolvedValue(undefined)
    try {
      const custom = lightTheme.new({
        'font-family': "'Manrope Variable', sans-serif",
        'font-family-label': 'Manrope Variable',
        'font-family-display': '"Cinzel Variable", serif'
      })
      custom.ensureFonts()
      expect(cinzel).toHaveBeenCalledOnce()
      expect(fraunces).not.toHaveBeenCalled()
      custom.theme['font-family-display'] = 'Fraunces Variable'
      custom.ensureFonts()
      custom.new().ensureFonts()
      expect(fraunces).toHaveBeenCalledOnce()
      expect(manrope).toHaveBeenCalledOnce()
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('ensureFonts triggers the theme font loader only once per instance', () => {
    let calls = 0
    const theme = warmPaperTheme.new({})
    const withLoader = new UITheme(theme.theme, {
      reactive: false,
      loadFonts: async () => {
        calls += 1
      }
    })
    withLoader.ensureFonts()
    withLoader.ensureFonts()
    expect(calls).toBe(1)
  })
})
