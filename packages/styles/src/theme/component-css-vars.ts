/**
 * Nav 侧栏外观映射表（深/浅变体 × 明/暗主题系列）。
 * 组件默认样式统一由各自 `style.scss` 的 `fn.component-var(comp, prop, fallback)` 内联，
 * `UTheme` 编辑器默认值回显统一维护在 `schema.ts`。
 */

/** 与 SCSS `fn.use-var($basename, $nodes...)` 输出一致 */
export function themeTokenVar(basename: string, ...nodes: Array<string | number>): string {
  const suffix = nodes.length ? `-${nodes.map(String).join('-')}` : ''
  return `var(--u-${basename}${suffix})`
}

function rgbaToken(token: string, alpha: number): string {
  return `rgba(var(--u-${token}-rgb), ${alpha})`
}

const T = themeTokenVar

function recordToDeclList(record: Record<string, string>): string[] {
  return Object.entries(record).map(([k, v]) => `${k}: ${v}`)
}

// ─── Nav 侧栏外观：深/浅变体 × 明/暗主题系列 ───

/** 侧栏外观变体：dark 深底浅字 / light 浅底深字 */
export type NavSidebarVariant = 'dark' | 'light'

export type NavSurfaceTone = 'dark' | 'light'

/**
 * 某主题系列 + 菜单变体下侧栏的实际底色色调。
 * 深色系列主题的两个变体都是深底（light 变体只是比内容区提亮一档）。
 */
export function navSurfaceTone(
  series: 'light' | 'dark',
  variant: NavSidebarVariant
): NavSurfaceTone {
  return series === 'dark' || variant === 'dark' ? 'dark' : 'light'
}

/** 注入 html 的核心表面装饰（仅保留全仓实际使用的 overlay 与 hairline） */
const navSurfaceCoreDark: Record<string, string> = {
  '--u-nav-surface-overlay': `radial-gradient(120% 70% at 0% 0%, ${rgbaToken('color-primary', 0.16)}, transparent 62%), linear-gradient(180deg, rgba(255, 255, 255, 0.04), rgba(0, 0, 0, 0.3))`,
  '--u-nav-surface-hairline': 'rgba(255, 255, 255, 0.07)'
}

const navSurfaceCoreLight: Record<string, string> = {
  '--u-nav-surface-overlay': `radial-gradient(120% 70% at 0% 0%, ${rgbaToken('color-primary', 0.08)}, transparent 62%), linear-gradient(180deg, rgba(255, 255, 255, 0.45), rgba(0, 0, 0, 0.02))`,
  '--u-nav-surface-hairline': T('border', 'color')
}

/** 完整表面装饰表（供 navSurfaceTokens() 工具函数按需读取，不注入 html） */
const navSurfaceDarkTone: Record<string, string> = {
  ...navSurfaceCoreDark,
  '--u-nav-surface-chip-bg': 'rgba(255, 255, 255, 0.055)',
  '--u-nav-surface-chip-border': 'rgba(255, 255, 255, 0.08)',
  '--u-nav-surface-chip-hover-bg': 'rgba(255, 255, 255, 0.09)',
  '--u-nav-surface-mark-ring': 'rgba(255, 255, 255, 0.14)',
  '--u-nav-surface-active-gradient': `linear-gradient(90deg, ${rgbaToken('color-primary', 0.35)}, ${rgbaToken('color-primary', 0.05)})`,
  '--u-nav-surface-active-ring': rgbaToken('color-primary', 0.16),
  '--u-nav-surface-accent': T('color', 'primary-text'),
  '--u-nav-surface-scrollbar': 'rgba(255, 255, 255, 0.22)',
  '--u-nav-surface-scrollbar-hover': 'rgba(255, 255, 255, 0.4)'
}

const navSurfaceLightTone: Record<string, string> = {
  ...navSurfaceCoreLight,
  '--u-nav-surface-chip-bg': 'rgba(15, 23, 42, 0.04)',
  '--u-nav-surface-chip-border': T('border', 'color'),
  '--u-nav-surface-chip-hover-bg': 'rgba(15, 23, 42, 0.07)',
  '--u-nav-surface-mark-ring': 'rgba(15, 23, 42, 0.1)',
  '--u-nav-surface-active-gradient': `linear-gradient(90deg, ${rgbaToken('color-primary', 0.16)}, ${rgbaToken('color-primary', 0.04)})`,
  '--u-nav-surface-active-ring': rgbaToken('color-primary', 0.08),
  '--u-nav-surface-accent': T('color', 'primary'),
  '--u-nav-surface-scrollbar': rgbaToken('text-color-assist', 0.4),
  '--u-nav-surface-scrollbar-hover': rgbaToken('text-color-assist', 0.6)
}

function withNavCoreSurface(
  appearance: Record<string, string>,
  series: 'light' | 'dark',
  variant: NavSidebarVariant
): Record<string, string> {
  const surface =
    navSurfaceTone(series, variant) === 'dark' ? navSurfaceCoreDark : navSurfaceCoreLight
  return { ...appearance, ...surface }
}

/** 深侧栏 · 浅色主题下：深底（text-color.title）+ 浅前景，与浅色内容区拉开区分度 */
const navSidebarDarkInLight: Record<string, string> = {
  '--u-nav-bg-color': T('text-color', 'title'),
  '--u-nav-color': 'rgba(255, 255, 255, 0.72)',
  '--u-nav-hover-bg': 'rgba(255, 255, 255, 0.08)',
  '--u-nav-hover-color': T('text-color', 'white'),
  '--u-nav-active-bg': rgbaToken('color-primary', 0.22),
  '--u-nav-active-color': T('text-color', 'white'),
  '--u-nav-strong-color': T('text-color', 'white'),
  '--u-nav-second-color': 'rgba(255, 255, 255, 0.45)',
  '--u-nav-sub-border-color': 'rgba(255, 255, 255, 0.15)',
  '--u-nav-rail-bg': 'rgba(0, 0, 0, 0.2)'
}

/** 浅侧栏 · 浅色主题下：比内容区 top 低一档的浅底 + 深前景 */
const navSidebarLightInLight: Record<string, string> = {
  '--u-nav-bg-color': T('bg-color', 'middle'),
  '--u-nav-color': T('text-color', 'title'),
  '--u-nav-hover-bg': rgbaToken('text-color-title', 0.08),
  '--u-nav-hover-color': T('text-color', 'title'),
  '--u-nav-active-bg': rgbaToken('color-primary', 0.1),
  '--u-nav-active-color': T('color', 'primary'),
  '--u-nav-strong-color': T('text-color', 'title'),
  '--u-nav-second-color': T('text-color', 'second'),
  '--u-nav-sub-border-color': rgbaToken('border-color', 0.52),
  '--u-nav-rail-bg': T('bg-color', 'bottom')
}

/** 深侧栏 · 深色主题下：比内容区 top 深一档 */
const navSidebarDarkInDark: Record<string, string> = {
  '--u-nav-bg-color': T('bg-color', 'middle'),
  '--u-nav-color': T('text-color', 'main'),
  '--u-nav-hover-bg': rgbaToken('text-color-title', 0.08),
  '--u-nav-hover-color': T('text-color', 'title'),
  '--u-nav-active-bg': rgbaToken('color-primary', 0.16),
  '--u-nav-active-color': T('text-color', 'white'),
  '--u-nav-strong-color': T('text-color', 'title'),
  '--u-nav-second-color': T('text-color', 'second'),
  '--u-nav-sub-border-color': rgbaToken('border-color', 0.52),
  '--u-nav-rail-bg': T('bg-color', 'bottom')
}

/** 浅侧栏 · 深色主题下：提亮侧栏（与深色内容区反向对比）；表面仍是深底，选中文字用白色保证对比度 */
const navSidebarLightInDark: Record<string, string> = {
  '--u-nav-bg-color': T('bg-color', 'top'),
  '--u-nav-color': T('text-color', 'title'),
  '--u-nav-hover-bg': rgbaToken('text-color-title', 0.08),
  '--u-nav-hover-color': T('text-color', 'title'),
  '--u-nav-active-bg': rgbaToken('color-primary', 0.22),
  '--u-nav-active-color': T('text-color', 'white'),
  '--u-nav-strong-color': T('text-color', 'title'),
  '--u-nav-second-color': T('text-color', 'second'),
  '--u-nav-sub-border-color': rgbaToken('border-color', 0.52),
  '--u-nav-rail-bg': T('bg-color', 'middle')
}

const navSidebarCssVars: Record<
  'light' | 'dark',
  Record<NavSidebarVariant, Record<string, string>>
> = {
  light: {
    dark: withNavCoreSurface(navSidebarDarkInLight, 'light', 'dark'),
    light: withNavCoreSurface(navSidebarLightInLight, 'light', 'light')
  },
  dark: {
    dark: withNavCoreSurface(navSidebarDarkInDark, 'dark', 'dark'),
    light: withNavCoreSurface(navSidebarLightInDark, 'dark', 'light')
  }
}

/** 某主题系列 + 侧栏变体下的 nav token（外观 + 核心表面装饰，键为 `--u-nav-*`） */
export function navSidebarTokens(
  series: 'light' | 'dark',
  variant: NavSidebarVariant
): Record<string, string> {
  return { ...navSidebarCssVars[series][variant] }
}

/** 某主题系列 + 侧栏变体下的完整 nav 表面装饰 token（键为 `--u-nav-surface-*`） */
export function navSurfaceTokens(
  series: 'light' | 'dark',
  variant: NavSidebarVariant
): Record<string, string> {
  const surface =
    navSurfaceTone(series, variant) === 'dark' ? navSurfaceDarkTone : navSurfaceLightTone
  return { ...surface }
}

export function resolveNavSidebarDecls(
  series: 'light' | 'dark',
  variant: NavSidebarVariant
): string[] {
  return recordToDeclList(navSidebarCssVars[series][variant])
}
