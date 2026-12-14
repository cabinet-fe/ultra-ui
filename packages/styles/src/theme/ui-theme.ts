import { isObj, str } from '@cat-kit/core'
import { withUnit } from '@veltra/utils'
import { reactive, toRaw, watch } from 'vue'

import {
  navSurfaceTone,
  resolveNavSidebarDecls,
  type NavSidebarVariant
} from './component-css-vars'
import { fontLoaders } from './font-loaders'
import { isGlobalGlassEnabled } from './glass-state'
import { colorToRgbString, hexWithAlpha, isHexColor, mixColor, parseColorToRgb } from './helper'
import type { Theme } from './type'

type RecursivePartial<T> = {
  [P in keyof T]?: T[P] extends object ? RecursivePartial<T[P]> : T[P]
}

/** 主题系列：浅色或深色。决定语义衍生 token 与 html[data-theme] */
export type ThemeSeries = 'light' | 'dark'

export interface UIThemeOptions {
  /** 主题变更时是否自动重渲染，默认 true */
  reactive?: boolean
  /** 主题所属系列，默认 'light' */
  series?: ThemeSeries
  /** 按需加载主题字体（`loadTheme` 时触发，动态 import 字体 CSS） */
  loadFonts?: () => Promise<unknown>
}

function isGlassActive(filter: Theme['bg']['filter'] | undefined): boolean {
  const blur = filter?.blur?.trim()
  if (!blur || blur === 'none') return false
  return !/^blur\(\s*0(?:px)?\s*\)$/i.test(blur)
}

function hasExplicitAlpha(color: string): boolean {
  const trimmed = color.trim()
  if (/^#(?:[0-9a-fA-F]{4}|[0-9a-fA-F]{8})$/.test(trimmed)) return true
  return /^rgba\(/i.test(trimmed) || (trimmed.startsWith('rgb(') && trimmed.includes('/'))
}

/**
 * 基于不透明底色 `top` 沿 `top → target` 方向派生柔和的实色表面（如表格斑马纹 / 悬停行）。
 * 按系列限幅 RGB 欧氏色差，保留主题固有色相同时避免高对比主题的大面积行态过深；
 * 若 `target` 不可解析或与 `top` 过近，则回退朝 `fallbackTarget` 微混。
 */
function deriveSubtleSurface(
  top: string,
  target: string,
  fallbackTarget: string,
  maxDist: number,
  maxRatio: number,
  fallbackRatio: number,
  cssFallback: string
): string {
  const topRgb = parseColorToRgb(top)
  if (!topRgb) return cssFallback

  const targetRgb = parseColorToRgb(target)
  if (targetRgb) {
    const dist = Math.hypot(
      targetRgb[0] - topRgb[0],
      targetRgb[1] - topRgb[1],
      targetRgb[2] - topRgb[2]
    )
    if (dist >= 4) {
      return mixColor(top, target, Math.min(maxRatio, maxDist / dist))
    }
  }

  if (parseColorToRgb(fallbackTarget)) {
    return mixColor(top, fallbackTarget, fallbackRatio)
  }

  return cssFallback
}

function clonePlain<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(clonePlain) as unknown as T
  }
  if (isObj(value)) {
    const out: Record<string, unknown> = {}
    for (const key of Object.keys(value)) {
      out[key] = clonePlain((value as Record<string, unknown>)[key])
    }
    return out as T
  }
  return value
}

function deepMergeClean(target: Record<string, any>, source: Record<string, any>): void {
  Object.keys(source).forEach((key) => {
    const sourceVal = source[key]
    if (isObj(sourceVal)) {
      if (!isObj(target[key])) {
        target[key] = {}
      }
      deepMergeClean(target[key], sourceVal as Record<string, any>)
    } else if (sourceVal || sourceVal === 0) {
      target[key] = sourceVal
    }
  })
}

const SKIP_ROOT_KEYS = new Set(['nav', 'breakpoint'])

/** 同一 loader 只执行一次，派生主题/重复 render 不重复触发动态 import */
const loadedFontLoaders = new WeakSet<() => Promise<unknown>>()

function requestFont(load: () => Promise<unknown>): void {
  if (loadedFontLoaders.has(load)) return
  loadedFontLoaders.add(load)
  void load().catch(() => loadedFontLoaders.delete(load))
}

const SKIP_SHADOW_KEYS = new Set(['x', 'y', 'blur', 'spread'])

export class UITheme {
  static themeID = 'ultra-ui-theme'

  private static adoptedSheet: CSSStyleSheet | null = null

  private static lastAppliedCss: string | null = null

  readonly theme: Theme

  series: ThemeSeries

  private readonly reactiveEnabled: boolean

  /** 主题字体加载器；动态 import 字体 CSS，模块缓存保证只执行一次 */
  readonly loadFonts?: () => Promise<unknown>

  private rafId: number | null = null

  constructor(theme: Theme, options?: UIThemeOptions) {
    this.reactiveEnabled = options?.reactive !== false
    this.series = options?.series ?? 'light'
    this.loadFonts = options?.loadFonts
    this.theme = reactive(theme) as Theme
    if (this.reactiveEnabled) {
      watch(this.theme, () => this.scheduleRender(), { deep: true })
    }
  }

  /** 显式 loader 优先。主题编辑器会原地换栈，按当前字族解析才能跟随切换。 */
  ensureFonts(): void {
    if (this.loadFonts) return requestFont(this.loadFonts)
    const theme = this.theme
    for (const stack of [
      theme['font-family'],
      theme['font-family-display'],
      theme['font-family-label']
    ]) {
      if (!stack) continue
      for (const part of stack.split(',')) {
        const name = part.trim().replace(/^['"]|['"]$/g, '')
        if (Object.hasOwn(fontLoaders, name)) requestFont(fontLoaders[name]!)
      }
    }
  }

  private scheduleRender(): void {
    if (typeof requestAnimationFrame !== 'function') {
      this.render()
      return
    }
    if (this.rafId !== null) return
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null
      this.render()
    })
  }

  private renderBase(
    theme: Record<string, unknown>,
    themeRules: string[] = [],
    parentKey = '--u'
  ): string[] {
    Object.keys(theme).forEach((key) => {
      // nav / breakpoint / bg.filter 与 bg.surfaceAlpha 子项 / shadow 几何参数 / 专门语义键不直接铺入 html
      if (parentKey === '--u' && SKIP_ROOT_KEYS.has(key)) return
      if (parentKey === '--u-bg' && (key === 'filter' || key === 'surfaceAlpha')) return
      if (parentKey === '--u-shadow' && SKIP_SHADOW_KEYS.has(key)) return
      if (parentKey === '--u-color' && key === 'onPrimary') return
      if (parentKey === '--u-bg-color' && key === 'selected') return

      const value = theme[key]
      const varKey = `${parentKey.startsWith('-') ? parentKey : str(parentKey).kebabCase()}-${str(key).kebabCase()}`
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        this.renderBase(value as Record<string, unknown>, themeRules, varKey)
      } else {
        if (value || value === 0) {
          const isUnitless = String(key).startsWith('font-weight')
          const v = isUnitless
            ? String(value as string | number)
            : withUnit(value as number | string, 'px')
          if (v !== undefined) {
            themeRules.push(`${varKey}: ${v}`)
          }
        }
      }
    })

    return themeRules
  }

  private renderBorder(theme: Theme): string[] {
    const shorthandKeys = (Object.keys(theme.border) as Array<keyof typeof theme.border>).filter(
      (key) => key !== 'mutedColor'
    )
    const border = shorthandKeys.map((key) => `var(--u-border-${key})`).join(' ')

    return [
      `--u-border: ${border}`,
      `--u-border-muted: var(--u-border-muted-color) var(--u-border-width) var(--u-border-style)`
    ]
  }

  private renderShadow(theme: Theme): string[] {
    const { x, y, blur, spread } = theme.shadow
    const dims = [x, y, blur, spread].map((n) => withUnit(n, 'px') ?? '0px').join(' ')
    return [`--u-shadow: ${dims} var(--u-shadow-color)`]
  }

  /** 输出 15 个核心颜色的 RGB 三元组（支持 hex 与 rgb/rgba；非法值跳过，绝不产出 NaN） */
  private renderRgbTokens(theme: Theme): string[] {
    const entries: Array<[string, string | undefined]> = [
      ['--u-color-primary-rgb', theme.color.primary],
      ['--u-color-success-rgb', theme.color.success],
      ['--u-color-warning-rgb', theme.color.warning],
      ['--u-color-danger-rgb', theme.color.danger],
      ['--u-color-info-rgb', theme.color.info],
      ['--u-text-color-title-rgb', theme['text-color'].title],
      ['--u-text-color-main-rgb', theme['text-color'].main],
      ['--u-text-color-second-rgb', theme['text-color'].second],
      ['--u-text-color-assist-rgb', theme['text-color'].assist],
      ['--u-text-color-white-rgb', theme['text-color'].white],
      ['--u-bg-color-top-rgb', theme.bg.color.top],
      ['--u-bg-color-bottom-rgb', theme.bg.color.bottom],
      ['--u-bg-color-black-rgb', theme.bg.color.black],
      ['--u-border-color-rgb', theme.border.color],
      ['--u-shadow-color-rgb', theme.shadow.color]
    ]

    const lines: string[] = []
    for (const [varName, rawColor] of entries) {
      if (typeof rawColor !== 'string') continue
      const rgb = colorToRgbString(rawColor)
      if (rgb) {
        lines.push(`${varName}: ${rgb}`)
      }
    }
    return lines
  }

  /** 核心语义派生层（焦点环、主色前景、深色可读主色、中性选中底色） */
  private renderSemanticTokens(theme: Theme): string[] {
    const ringAlpha = this.series === 'dark' ? 0.35 : 0.28
    const focusRing =
      typeof theme['focus-ring'] === 'string' && theme['focus-ring']
        ? theme['focus-ring']
        : `0 0 0 3px rgba(var(--u-color-primary-rgb), ${ringAlpha})`
    const focusRingDanger =
      typeof theme['focus-ring-danger'] === 'string' && theme['focus-ring-danger']
        ? theme['focus-ring-danger']
        : `0 0 0 3px rgba(var(--u-color-danger-rgb), ${ringAlpha})`

    const onPrimary = theme.color.onPrimary || 'var(--u-text-color-white)'
    const primaryText =
      this.series === 'dark' && parseColorToRgb(theme.color.primary)
        ? mixColor(theme.color.primary, '#ffffff', 0.3)
        : 'var(--u-color-primary)'
    const selectedBg = theme.bg.color.selected || (this.series === 'dark' ? '#262f3d' : '#ebf2fc')
    const isDark = this.series === 'dark'
    const rowStripeBg = deriveSubtleSurface(
      theme.bg.color.top,
      theme.bg.color.hover,
      theme['text-color'].title,
      isDark ? 8 : 10,
      0.5,
      isDark ? 0.025 : 0.02,
      'var(--u-bg-color-middle)'
    )
    const rowHoverBg = deriveSubtleSurface(
      theme.bg.color.top,
      theme.bg.color.hover,
      theme['text-color'].title,
      isDark ? 18 : 20,
      1,
      isDark ? 0.06 : 0.05,
      'var(--u-bg-color-hover)'
    )
    const optionHoverBg =
      this.series === 'dark'
        ? 'rgba(var(--u-text-color-title-rgb), 0.16)'
        : 'var(--u-bg-color-hover)'
    const optionSelectedBg =
      this.series === 'dark'
        ? 'rgba(var(--u-color-primary-rgb), 0.22)'
        : 'rgba(var(--u-color-primary-rgb), 0.16)'
    const alphaSubtle = this.series === 'dark' ? '0.16' : '0.1'

    return [
      `--u-focus-ring: ${focusRing}`,
      `--u-focus-ring-danger: ${focusRingDanger}`,
      `--u-color-on-primary: ${onPrimary}`,
      `--u-color-primary-text: ${primaryText}`,
      `--u-bg-color-selected: ${selectedBg}`,
      `--u-bg-color-row-stripe: ${rowStripeBg}`,
      `--u-bg-color-row-hover: ${rowHoverBg}`,
      `--u-bg-color-option-hover: ${optionHoverBg}`,
      `--u-bg-color-option-selected: ${optionSelectedBg}`,
      `--u-alpha-subtle: ${alphaSubtle}`
    ]
  }

  private renderBGFilter(theme: Theme, glass = isGlobalGlassEnabled()): string[] {
    const { filter, color, surfaceAlpha } = theme.bg
    const active = glass && isGlassActive(filter)
    const value = active ? `${filter.blur} ${filter.saturate}` : 'none'

    const defaultAlpha = this.series === 'dark' ? { top: 85, middle: 82 } : { top: 90, middle: 86 }
    const topAlpha = surfaceAlpha?.top ?? defaultAlpha.top
    const middleAlpha = surfaceAlpha?.middle ?? defaultAlpha.middle
    const fallbackTop =
      hasExplicitAlpha(color.top) && parseColorToRgb(color.top)
        ? 'rgb(var(--u-bg-color-top-rgb))'
        : 'var(--u-bg-color-top)'
    const surfaceTop = !active
      ? fallbackTop
      : !hasExplicitAlpha(color.top) && parseColorToRgb(color.top)
        ? hexWithAlpha(color.top, topAlpha)
        : 'var(--u-bg-color-top)'
    const surfaceMiddle =
      active && !hasExplicitAlpha(color.middle) && parseColorToRgb(color.middle)
        ? hexWithAlpha(color.middle, middleAlpha)
        : 'var(--u-bg-color-middle)'

    return [
      `--u-bg-filter: ${value}`,
      `--u-bg-surface-top: ${surfaceTop}`,
      `--u-bg-surface-middle: ${surfaceMiddle}`
    ]
  }

  private static dedupeDecls(decls: string[]): string[] {
    const map = new Map<string, string>()
    for (const decl of decls) {
      const idx = decl.indexOf(':')
      if (idx < 0) continue
      const key = decl.slice(0, idx).trim()
      const val = decl.slice(idx + 1).trim()
      if (!key || !val) continue
      map.set(key, val)
    }
    return [...map.entries()].map(([k, v]) => `${k}: ${v}`)
  }

  /** 主题变量声明列表，均为 `--u-` 前缀的去重 CSS 自定义属性 */
  themeToDeclarationList(theme: Theme): string[] {
    const raw = theme as unknown as Record<string, unknown>
    return UITheme.dedupeDecls([
      ...this.renderBase(raw),
      ...this.renderRgbTokens(theme),
      ...this.renderSemanticTokens(theme),
      ...this.renderShadow(theme),
      ...this.renderBGFilter(theme),
      ...this.renderBorder(theme)
    ])
  }

  private static declarationBlock(decls: string[]): string {
    return decls.join(';')
  }

  private navSidebarVariant(theme: Theme): NavSidebarVariant {
    return theme.nav?.variant === 'light' ? 'light' : 'dark'
  }

  /**
   * 主题 nav 覆盖声明：顶层字符串键对所有变体生效；
   * `nav.variants[variant]` 只对该变体生效，追加在最后（同规则后者生效）。
   */
  private navOverrideDecls(theme: Theme, variant: NavSidebarVariant): string[] {
    const nav = theme.nav ?? {}
    const toDecls = (record: Record<string, any> | undefined) =>
      Object.keys(record ?? {})
        .filter((key) => {
          const val = record![key]
          return (typeof val === 'string' && val.length > 0) || typeof val === 'number'
        })
        .map((key) => {
          const val = record![key]
          const normalized = typeof val === 'number' ? withUnit(val, 'px') : val
          return `--u-nav-${str(key).kebabCase()}: ${normalized}`
        })

    const topLevel: Record<string, any> = { ...nav }
    delete topLevel.variant
    delete topLevel.variants

    return [...toDecls(topLevel), ...toDecls(nav.variants?.[variant])]
  }

  /** 指定系列 + 变体的 nav 声明（内置 token + 主题覆盖），供 html 级与容器级注入共用 */
  private navSeriesDecls(
    theme: Theme,
    series: ThemeSeries,
    variant: NavSidebarVariant,
    themeVars?: Map<string, string>,
    glass = isGlobalGlassEnabled()
  ): string[] {
    const baseDecls = [...resolveNavSidebarDecls(series, variant)]
    // 浅色主题 + 浅色侧栏：自动计算加深主色作为激活文字色，确保 13px 正文对比度
    if (series === 'light' && variant === 'light' && parseColorToRgb(theme.color.primary)) {
      baseDecls.push(`--u-nav-active-color: ${mixColor(theme.color.primary, '#000000', 0.25)}`)
    }

    const decls = [...baseDecls, ...this.navOverrideDecls(theme, variant)]
    if (!glass || !isGlassActive(theme.bg?.filter)) {
      decls.push('--u-nav-bg-surface: var(--u-nav-bg-color)')
      return decls
    }

    const navVars = UITheme.toVariableMap(decls)
    const rawNavBg = navVars.get('--u-nav-bg-color') ?? ''
    const resolvedThemeVars = themeVars ?? UITheme.toVariableMap(this.themeToDeclarationList(theme))
    const resolvedNavBg = UITheme.resolveVarValue(rawNavBg, navVars, resolvedThemeVars)
    const customNavAlpha =
      rawNavBg === 'var(--u-bg-color-middle)'
        ? theme.bg.surfaceAlpha?.middle
        : rawNavBg === 'var(--u-bg-color-top)'
          ? theme.bg.surfaceAlpha?.top
          : undefined
    const alpha = customNavAlpha ?? (navSurfaceTone(series, variant) === 'dark' ? 84 : 88)
    const navSurface = isHexColor(resolvedNavBg)
      ? hexWithAlpha(resolvedNavBg, alpha)
      : 'var(--u-nav-bg-color)'
    decls.push(`--u-nav-bg-surface: ${navSurface}`)
    return decls
  }

  /**
   * nav 侧栏外观声明：默认按主题 `nav.variant` 取内置深/浅侧栏 token，
   * 主题 `nav` 的其余键作为 `--u-nav-*` 覆盖追加在最后（同规则后者生效）。
   * @param variant 显式指定变体（容器级/预览取色用），不传取主题默认变体
   */
  navSidebarDecls(theme: Theme, variant?: NavSidebarVariant): string[] {
    return this.navSeriesDecls(theme, this.series, variant ?? this.navSidebarVariant(theme))
  }

  /**
   * 派生指定菜单变体的主题。变体专属外观由 `nav.variants` 声明，
   * 切换时不再需要手动展开 `navSidebarTokens` 覆盖预设个性色。
   */
  withNavVariant(variant: NavSidebarVariant): UITheme {
    return this.new({ nav: { variant } })
  }

  private static toVariableMap(decls: string[]): Map<string, string> {
    const map = new Map<string, string>()
    for (const decl of decls) {
      const index = decl.indexOf(':')
      if (index < 0) continue
      map.set(decl.slice(0, index).trim(), decl.slice(index + 1).trim())
    }
    return map
  }

  /** 把 token 值里的 `var(--u-*)` 递归解析成具体色值（供主题预览/取色） */
  private static resolveVarValue(value: string, ...maps: Array<Map<string, string>>): string {
    let resolved = value
    for (let depth = 0; depth < 6 && resolved.includes('var(--u-'); depth += 1) {
      const next = resolved.replace(/var\((--u-[\w-]+)\)/g, (raw, name: string) => {
        for (const map of maps) {
          const hit = map.get(name)
          if (hit !== undefined) return hit
        }
        return raw
      })
      if (next === resolved) break
      resolved = next
    }
    return resolved
  }

  /**
   * 解析当前主题某菜单变体的具体色值（键为去掉 `--u-nav-` 前缀的 token 名，
   * 如 `'bg-color'`、`'active-color'`、`'surface-hairline'`）。
   * 用于主题选择器预览等「主题未加载到 DOM 也要取色」的场景。
   */
  navSidebarColors(variant?: NavSidebarVariant): Record<string, string> {
    const raw = toRaw(this.theme) as Theme
    const target = variant ?? this.navSidebarVariant(raw)
    const themeVars = UITheme.toVariableMap(this.themeToDeclarationList(raw))
    const navVars = UITheme.toVariableMap(this.navSeriesDecls(raw, this.series, target, themeVars))
    const colors: Record<string, string> = {}
    for (const [name, value] of navVars) {
      colors[name.replace(/^--u-nav-/, '')] = UITheme.resolveVarValue(value, themeVars, navVars)
    }
    return colors
  }

  private static removeExistingStyleTag(doc: Document): void {
    const el = doc.getElementById(UITheme.themeID)
    if (el?.parentNode) {
      el.parentNode.removeChild(el)
    }
  }

  private static applyGlobalCSS(css: string): void {
    const doc = typeof document !== 'undefined' ? document : undefined
    if (!doc) return

    const canAdopt =
      typeof CSSStyleSheet !== 'undefined' && 'adoptedStyleSheets' in Document.prototype

    if (canAdopt) {
      const mounted =
        UITheme.adoptedSheet !== null && doc.adoptedStyleSheets.includes(UITheme.adoptedSheet)
      if (mounted && UITheme.lastAppliedCss === css) return

      UITheme.removeExistingStyleTag(doc)
      if (!UITheme.adoptedSheet) {
        UITheme.adoptedSheet = new CSSStyleSheet()
      }
      if (!doc.adoptedStyleSheets.includes(UITheme.adoptedSheet)) {
        doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, UITheme.adoptedSheet]
      }
      UITheme.adoptedSheet.replaceSync(css)
      UITheme.lastAppliedCss = css
    } else {
      if (UITheme.adoptedSheet) {
        UITheme.adoptedSheet = null
      }
      let style = doc.getElementById(UITheme.themeID)
      if (style && UITheme.lastAppliedCss === css) return
      if (!style) {
        style = doc.createElement('style')
        style.id = UITheme.themeID
        doc.head.appendChild(style)
      }
      style.textContent = css
      UITheme.lastAppliedCss = css
    }
  }

  /**
   * 注入主题：全局基础 / RGB / 语义 token + nav 侧栏外观，写入 html[data-theme]；
   * 同时仅注入当前系列对应的 2 组容器级菜单变体规则（`[data-nav-variant]`）与 `html[data-nav-surface]`。
   */
  render(): void {
    this.ensureFonts()
    if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    const raw = toRaw(this.theme)
    const activeVariant = this.navSidebarVariant(raw)
    const themeDecls = this.themeToDeclarationList(raw)
    const themeVars = UITheme.toVariableMap(themeDecls)
    const activeNavDecls = this.navSeriesDecls(raw, this.series, activeVariant, themeVars)
    const decls = UITheme.dedupeDecls([...themeDecls, ...activeNavDecls])
    const block = UITheme.declarationBlock(decls)
    // 仅生成当前主题系列的 2 组容器级变体，压缩注入 CSS 体积
    const variantRules = (['dark', 'light'] as const).map((variant) => {
      const variantBlock = UITheme.declarationBlock(
        UITheme.dedupeDecls(this.navSeriesDecls(raw, this.series, variant, themeVars))
      )
      return `html[data-theme="${this.series}"] [data-nav-variant="${variant}"] { ${variantBlock} }`
    })
    UITheme.applyGlobalCSS([`html { ${block} }`, ...variantRules].join('\n'))
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = this.series
      document.documentElement.dataset.navSurface = navSurfaceTone(this.series, activeVariant)
      document.documentElement.dataset.glass = isGlobalGlassEnabled() ? 'on' : 'off'
    }
  }

  new(customTheme: RecursivePartial<Theme> = {}, options?: { series?: ThemeSeries }): UITheme {
    const base = clonePlain(toRaw(this.theme)) as Record<string, any>
    deepMergeClean(base, customTheme as Record<string, any>)
    return new UITheme(base as Theme, {
      reactive: this.reactiveEnabled,
      series: options?.series ?? this.series,
      loadFonts: this.loadFonts
    })
  }
}
