import { isHexColor, mixColor, parseColorToRgb } from './helper'
import type { Theme } from './type'
import type { ThemeSeries } from './ui-theme'

function linear(channel: number): number {
  const value = channel / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

/** 只比较可静态解析的不透明色，透明色需要知道实际底层表面。 */
function luminance(color: string): number | undefined {
  const value = color.trim()
  if (!isHexColor(value) && !/^rgb\([^/]+\)$/i.test(value)) return
  const rgb = parseColorToRgb(value)
  if (!rgb) return
  return 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2])
}

export function contrastRatio(a: string, b: string): number | undefined {
  const x = luminance(a)
  const y = luminance(b)
  if (x === undefined || y === undefined) return
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

const WHITE = 'var(--u-text-color-white)'
const BLACK = 'var(--u-bg-color-black)'

/** 实心按钮默认共用主色前景，仅为对比度不足的状态输出组件变量。 */
export function solidForegrounds(theme: Theme, series: ThemeSeries): string[] {
  const white = theme['text-color'].white
  const black = theme.bg.color.black

  function resolve(color: string): string {
    if (color === WHITE) return white
    if (color === BLACK) return black
    return color
  }

  function readable(background: string, preferred: string): string {
    const ratio = contrastRatio(background, resolve(preferred))
    if (ratio === undefined || ratio >= 4.5) return preferred
    if ((contrastRatio(background, white) ?? 0) >= 4.5) return WHITE
    if ((contrastRatio(background, black) ?? 0) >= 4.5) return BLACK
    return contrastRatio(background, '#000')! >= 4.5 ? '#000' : '#fff'
  }

  const onPrimary = theme.color.onPrimary || readable(theme.color.primary, WHITE)
  const declarations = [`--u-color-on-primary: ${onPrimary}`]
  const dark = series === 'dark'
  for (const tone of ['primary', 'success', 'warning', 'danger', 'info'] as const) {
    const key = `${tone}-text-color`
    const explicit = theme.button?.[key]
    const ink =
      explicit || (tone === 'primary' ? onPrimary : readable(theme.color[tone], onPrimary))
    if (!explicit && ink !== onPrimary) declarations.push(`--u-button-${key}: ${ink}`)

    // 默认悬停叠层可能让深字浅底变暗，或让浅字深底变亮。只在反向叠色能达标时切换。
    const overlayKey = `${tone}-hover-overlay`
    if (theme.button?.[overlayKey]) continue
    const bg = resolve(theme.button?.[`${tone}-hover-bg`] || theme.color[tone])
    const fg = resolve(theme.button?.[`${tone}-hover-color`] || ink)
    if (luminance(bg) === undefined) continue
    const hover = mixColor(bg, dark ? white : black, dark ? 0.1 : 0.08)
    const ratio = contrastRatio(fg, hover)
    if (ratio === undefined || ratio >= 4.5) continue
    const reverse = mixColor(bg, dark ? black : white, dark ? 0.08 : 0.1)
    if ((contrastRatio(fg, reverse) ?? 0) < 4.5) continue
    const tint = dark
      ? 'rgba(var(--u-bg-color-black-rgb), 0.08)'
      : 'rgba(var(--u-text-color-white-rgb), 0.1)'
    declarations.push(`--u-button-${overlayKey}: linear-gradient(${tint}, ${tint})`)
  }
  return declarations
}
