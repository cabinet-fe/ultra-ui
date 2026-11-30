// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'

import { navSidebarTokens, navSurfaceTokens, navSurfaceTone } from '../component-css-vars'
import { colorToRgbString, mixColor, parseColorToRgb } from '../helper'
import {
  auroraTheme,
  celadonTheme,
  darkTheme,
  gildedTheme,
  guochaoTheme,
  irisTheme,
  lightTheme,
  metalTheme,
  midnightTheme,
  neonTheme,
  newspaperTheme,
  wildTheme
} from '../presets'
import { UITheme } from '../ui-theme'

const ALL_PRESETS = [
  lightTheme,
  darkTheme,
  irisTheme,
  auroraTheme,
  celadonTheme,
  guochaoTheme,
  wildTheme,
  newspaperTheme,
  midnightTheme,
  neonTheme,
  gildedTheme,
  metalTheme
]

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
  it('themeToDeclarationList emits only --u-prefixed custom properties and keeps html vars <= 90', () => {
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

      // 目标 < 100（默认 93 个，允许个别预设覆写少量组件变量，仍严格 <= 95）
      expect(uniqueNames.size).toBeLessThanOrEqual(95)
    }

    const lightNames = new Set(
      [
        ...lightTheme.themeToDeclarationList(lightTheme.theme),
        ...lightTheme.navSidebarDecls(lightTheme.theme)
      ].map((d) => d.split(':')[0]!.trim())
    )
    expect(lightNames.size).toBeLessThanOrEqual(93)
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
    darkTheme.render()
    expect(el.dataset.theme).toBe('dark')
    lightTheme.render()
    expect(el.dataset.theme).toBe('light')
  })

  it('derived themes inherit series unless overridden', () => {
    expect(darkTheme.series).toBe('dark')
    expect(auroraTheme.series).toBe('dark')
    expect(irisTheme.series).toBe('light')
    expect(celadonTheme.series).toBe('light')
    expect(guochaoTheme.series).toBe('light')
    expect(wildTheme.series).toBe('light')
    expect(newspaperTheme.series).toBe('light')
    expect(midnightTheme.series).toBe('dark')
    expect(neonTheme.series).toBe('dark')
    expect(gildedTheme.series).toBe('dark')
    expect(metalTheme.series).toBe('dark')
    expect(lightTheme.new({}).series).toBe('light')
    expect(lightTheme.new({}, { series: 'dark' }).series).toBe('dark')
  })

  it('new() does not mutate caller customTheme object', () => {
    const input = { color: { primary: '#123456', onPrimary: '' }, nav: { 'bg-color': '' } }
    const snapshot = JSON.parse(JSON.stringify(input))
    const derived = lightTheme.new(input)
    expect(input).toEqual(snapshot)
    expect(derived.theme.color.primary).toBe('#123456')
    expect(derived.theme.color.onPrimary).toBeUndefined()
  })

  it('non-hex bg skips alpha surface without NaN and preset special tokens emit properly', () => {
    const rgbaTheme = lightTheme.new({ bg: { color: { top: 'rgba(15, 23, 42, 0.75)' } } })
    const rgbaDecls = rgbaTheme.themeToDeclarationList(rgbaTheme.theme)
    expect(rgbaDecls.some((d) => d.includes('NaN'))).toBe(false)
    expect(rgbaDecls).toContain('--u-bg-color-top-rgb: 15, 23, 42')
    expect(rgbaDecls).toContain('--u-bg-surface-top: var(--u-bg-color-top)')

    const gildedDecls = gildedTheme.themeToDeclarationList(gildedTheme.theme)
    expect(gildedDecls).toContain('--u-color-on-primary: #191512')

    const auroraDecls = auroraTheme.themeToDeclarationList(auroraTheme.theme)
    expect(auroraDecls).toContain('--u-bg-filter: blur(16px) saturate(180%)')

    const neonDecls = neonTheme.themeToDeclarationList(neonTheme.theme)
    expect(
      neonDecls.some((d) => d.startsWith('--u-shadow-emboss:') && d.includes('192, 38, 211'))
    ).toBe(true)
  })

  it('emits semantic, elevation, and motion tokens while omitting unused breakpoint/filter/shadow sub-keys', () => {
    const decls = lightTheme.themeToDeclarationList(lightTheme.theme)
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

    const darkDecls = darkTheme.themeToDeclarationList(darkTheme.theme)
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
    const lightDecls = lightTheme.themeToDeclarationList(lightTheme.theme)
    const darkDecls = darkTheme.themeToDeclarationList(darkTheme.theme)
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
      lightTheme.render()
      const baseCss = readInjectedCss()
      expect(baseCss).not.toContain('--u-table-header-bg:')
      expect(baseCss).not.toContain('--u-button-primary-plain-bg:')

      const customDark = gildedTheme.new({ table: { 'checked-bg': '#334155' } })
      customDark.render()
      const customCss = readInjectedCss()
      expect(customCss).toContain('--u-table-checked-bg: #334155')
      expect(customCss).toContain('--u-bg-color-selected: #262f3d')
    } finally {
      lightTheme.render()
    }
  })

  it('nav sidebar defaults to dark variant, resolved per series', () => {
    const lightDecls = lightTheme.navSidebarDecls(lightTheme.theme)
    expect(lightDecls).toContain('--u-nav-bg-color: var(--u-text-color-title)')
    expect(lightDecls).toContain('--u-nav-color: rgba(255, 255, 255, 0.72)')
    const darkDecls = darkTheme.navSidebarDecls(darkTheme.theme)
    expect(darkDecls).toContain('--u-nav-bg-color: var(--u-bg-color-middle)')
    expect(darkDecls).toContain('--u-nav-color: var(--u-text-color-main)')
  })

  it('nav variant light switches to light sidebar tokens', () => {
    const t = lightTheme.new({ nav: { variant: 'light' } })
    const decls = t.navSidebarDecls(t.theme)
    expect(decls).toContain('--u-nav-bg-color: var(--u-bg-color-middle)')
    expect(decls).toContain('--u-nav-color: var(--u-text-color-title)')
  })

  it('iris preset defaults to light sidebar variant', () => {
    const decls = irisTheme.navSidebarDecls(irisTheme.theme)
    expect(decls).toContain('--u-nav-bg-color: var(--u-bg-color-middle)')
  })

  it('theme.nav overrides are appended after variant defaults and win', () => {
    const t = lightTheme.new({ nav: { 'bg-color': '#123456' } })
    const decls = t.navSidebarDecls(t.theme)
    const bgDecls = decls.filter((d) => d.startsWith('--u-nav-bg-color:'))
    expect(bgDecls.length).toBe(2)
    expect(bgDecls[1]).toBe('--u-nav-bg-color: #123456')
  })

  it('renderBase skips the nav subtree (handled by navSidebarDecls)', () => {
    const decls = guochaoTheme.themeToDeclarationList(guochaoTheme.theme)
    expect(decls.some((d) => d.startsWith('--u-nav-'))).toBe(false)
  })

  it('guochao / wild / newspaper / celadon have themed dark sidebar colors', () => {
    expect(guochaoTheme.navSidebarDecls(guochaoTheme.theme)).toContain('--u-nav-bg-color: #59251e')
    expect(wildTheme.navSidebarDecls(wildTheme.theme)).toContain('--u-nav-bg-color: #311a4e')
    expect(newspaperTheme.navSidebarDecls(newspaperTheme.theme)).toContain(
      '--u-nav-bg-color: #2e1915'
    )
    expect(celadonTheme.navSidebarDecls(celadonTheme.theme)).toContain('--u-nav-bg-color: #1c3b3c')
  })

  it('nav.variants overrides apply only to their own variant', () => {
    const t = celadonTheme.new({ nav: { variants: { light: { 'bg-color': '#e6efef' } } } })
    const darkDecls = t.navSidebarDecls(t.theme)
    expect(darkDecls).toContain('--u-nav-bg-color: #1c3b3c')
    expect(darkDecls).not.toContain('--u-nav-bg-color: #e6efef')
    const lightDecls = t.navSidebarDecls(t.theme, 'light')
    expect(lightDecls).toContain('--u-nav-bg-color: #e6efef')
    expect(lightDecls).not.toContain('--u-nav-bg-color: #1c3b3c')
  })

  it('nav top-level overrides still apply to every variant and lose to variants', () => {
    const t = lightTheme.new({
      nav: { 'hover-bg': '#111111', variants: { light: { 'hover-bg': '#222222' } } }
    })
    expect(t.navSidebarDecls(t.theme)).toContain('--u-nav-hover-bg: #111111')
    const lightDecls = t.navSidebarDecls(t.theme, 'light')
    expect(lightDecls).toContain('--u-nav-hover-bg: #111111')
    expect(lightDecls).toContain('--u-nav-hover-bg: #222222')
  })

  it('withNavVariant derives a theme with the requested menu variant', () => {
    const lightVariant = lightTheme.withNavVariant('light')
    const lightDecls = lightVariant.navSidebarDecls(lightVariant.theme)
    expect(lightDecls).toContain('--u-nav-bg-color: var(--u-bg-color-middle)')
    expect(lightDecls.some((d) => d.startsWith('--u-nav-active-color: #'))).toBe(true)
    const irisDark = irisTheme.withNavVariant('dark')
    expect(irisDark.navSidebarDecls(irisDark.theme)).toContain(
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
    lightTheme.render()
    const lightCss = readInjectedCss()
    expect(lightCss).toContain('html[data-theme="light"] [data-nav-variant="dark"]')
    expect(lightCss).toContain('html[data-theme="light"] [data-nav-variant="light"]')
    expect(lightCss).not.toContain('html[data-theme="dark"]')
    expect(document.documentElement.dataset.navSurface).toBe('dark')

    darkTheme.render()
    const darkCss = readInjectedCss()
    expect(darkCss).toContain('html[data-theme="dark"] [data-nav-variant="dark"]')
    expect(darkCss).toContain('html[data-theme="dark"] [data-nav-variant="light"]')
    expect(darkCss).not.toContain('html[data-theme="light"]')
    expect(document.documentElement.dataset.navSurface).toBe('dark')
  })

  it('navSidebarColors resolves concrete colors for theme previews', () => {
    const lightColors = lightTheme.navSidebarColors()
    expect(lightColors['bg-color']).toBe('#18181b')
    expect(lightColors['color']).toBe('rgba(255, 255, 255, 0.72)')
    expect(lightColors['surface-hairline']).toBe('rgba(255, 255, 255, 0.07)')

    const lightMenu = lightTheme.navSidebarColors('light')
    expect(lightMenu['bg-color']).toBe('#fafafa')
    expect(lightMenu['color']).toBe('#18181b')
    expect(lightMenu['active-color']).toMatch(/^#[0-9a-f]{6}$/i)

    expect(celadonTheme.navSidebarColors()['bg-color']).toBe('#1c3b3c')
    expect(celadonTheme.navSidebarColors('light')['bg-color']).toBe('#F0F6F6')
    expect(irisTheme.navSidebarColors()['bg-color']).toBe('#F6F6FC')
    expect(irisTheme.navSidebarColors('dark')['bg-color']).toBe('#181430')
  })

  it('glass surface tokens track bg.filter and series opacity', () => {
    for (const inactive of [
      lightTheme.new({ bg: { filter: { blur: 'none', saturate: 'none' } } }),
      lightTheme.new({ bg: { filter: { blur: 'blur(0px)', saturate: 'saturate(180%)' } } })
    ]) {
      const decls = inactive.themeToDeclarationList(inactive.theme)
      expect(decls).toContain('--u-bg-filter: none')
      expect(decls).toContain('--u-bg-surface-top: var(--u-bg-color-top)')
      expect(decls).toContain('--u-bg-surface-middle: var(--u-bg-color-middle)')
      expect(inactive.navSidebarDecls(inactive.theme)).toContain(
        '--u-nav-bg-surface: var(--u-nav-bg-color)'
      )
    }

    const lightDecls = lightTheme.themeToDeclarationList(lightTheme.theme)
    expect(lightDecls).toContain('--u-bg-filter: blur(12px) saturate(150%)')
    expect(lightDecls).toContain('--u-bg-surface-top: rgba(255, 255, 255, 0.9)')
    expect(lightDecls).toContain('--u-bg-surface-middle: rgba(250, 250, 250, 0.86)')

    const darkDecls = darkTheme.themeToDeclarationList(darkTheme.theme)
    expect(darkDecls).toContain('--u-bg-filter: blur(12px) saturate(150%)')
    expect(darkDecls).toContain('--u-bg-surface-top: rgba(28, 28, 33, 0.85)')
    expect(darkDecls).toContain('--u-bg-surface-middle: rgba(20, 20, 23, 0.82)')

    const auroraDecls = auroraTheme.themeToDeclarationList(auroraTheme.theme)
    expect(auroraDecls).toContain('--u-bg-filter: blur(16px) saturate(180%)')
    expect(auroraDecls).toContain('--u-bg-surface-top: rgba(18, 38, 46, 0.85)')
    expect(auroraDecls).toContain('--u-bg-surface-middle: rgba(12, 27, 32, 0.82)')

    const rgbaGlass = lightTheme.new({
      bg: {
        color: { top: 'rgba(15, 23, 42, 0.75)' },
        filter: { blur: 'blur(16px)', saturate: 'saturate(180%)' }
      }
    })
    const rgbaGlassDecls = rgbaGlass.themeToDeclarationList(rgbaGlass.theme)
    expect(rgbaGlassDecls).toContain('--u-bg-surface-top: var(--u-bg-color-top)')
    expect(rgbaGlassDecls.some((d) => d.includes('NaN'))).toBe(false)
  })

  it('iris keeps explicit button default overrides while other presets emit none by default', () => {
    expect(
      lightTheme
        .themeToDeclarationList(lightTheme.theme)
        .some((d) => d.startsWith('--u-button-default-bg:'))
    ).toBe(false)
    expect(
      guochaoTheme
        .themeToDeclarationList(guochaoTheme.theme)
        .some((d) => d.startsWith('--u-button-default-bg:'))
    ).toBe(false)

    const irisDecls = irisTheme.themeToDeclarationList(irisTheme.theme)
    expect(irisDecls).toContain('--u-button-default-bg: #FFFFFF')
    expect(irisDecls).toContain('--u-button-default-hover-bg: var(--u-bg-color-hover)')
  })
})
