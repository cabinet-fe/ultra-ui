/**
 * 统计报告图表主题：从当前 @veltra/styles 主题 token 解析 Chart.js 调色板与
 * 文字 / 网格 / 悬浮层颜色；语义色不足时按主题饱和度最高的语义色旋转色相补色，
 * 保持中性主题的低饱和气质。
 */
import { parseColorToRgb } from '@veltra/styles/theme'

type Rgb = [number, number, number]

export interface ChartTheme {
  /** 系列 / 饼图扇区调色板（不重复，至少 10 色） */
  palette: string[]
  text: { title: string; main: string; second: string }
  surface: string
  grid: string
  zeroLine: string
  border: string
  fontFamily: string
  radius: number
}

function readVar(style: CSSStyleDeclaration, name: string, fallback: string): string {
  return style.getPropertyValue(name).trim() || fallback
}

/** 主题色转指定不透明度；无法解析时原样返回 */
export function withAlpha(color: string, alpha: number): string {
  const rgb = parseColorToRgb(color)
  if (!rgb) return color
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
}

function rgbToHsl([r, g, b]: Rgb): [number, number, number] {
  const red = r / 255
  const green = g / 255
  const blue = b / 255
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const lightness = (max + min) / 2
  if (max === min) return [0, 0, lightness]
  const delta = max - min
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min)
  const hue =
    max === red
      ? (green - blue) / delta + (green < blue ? 6 : 0)
      : max === green
        ? (blue - red) / delta + 2
        : (red - green) / delta + 4
  return [hue * 60, saturation, lightness]
}

function hslToHex(hue: number, saturation: number, lightness: number): string {
  const h = ((hue % 360) + 360) % 360
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = lightness - chroma / 2
  const [r, g, b] =
    h < 60
      ? [chroma, x, 0]
      : h < 120
        ? [x, chroma, 0]
        : h < 180
          ? [0, chroma, x]
          : h < 240
            ? [0, x, chroma]
            : h < 300
              ? [x, 0, chroma]
              : [chroma, 0, x]
  const channel = (value: number) =>
    Math.round((value + m) * 255)
      .toString(16)
      .padStart(2, '0')
  return `#${channel(r)}${channel(g)}${channel(b)}`
}

function colorDistance(a: Rgb, b: Rgb): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

/** 在已有色相环的最大空档取中点，补色尽量避开语义色并保持色相均匀 */
function largestHueGap(hues: number[]): number {
  const sorted = [...new Set(hues.map((hue) => ((hue % 360) + 360) % 360))].sort((a, b) => a - b)
  if (!sorted.length) return 210
  if (sorted.length === 1) return (sorted[0]! + 180) % 360
  let bestHue = sorted[0]!
  let bestGap = 0
  for (const [index, current] of sorted.entries()) {
    const next = index === sorted.length - 1 ? sorted[0]! + 360 : sorted[index + 1]!
    const gap = next - current
    if (gap > bestGap) {
      bestGap = gap
      bestHue = (current + gap / 2) % 360
    }
  }
  return bestHue
}

export function buildChartPalette(tokens: string[], surface: string, minSize = 10): string[] {
  const palette: string[] = []
  const parsed: Rgb[] = []
  const push = (color: string, minDistance = 0) => {
    const rgb = parseColorToRgb(color)
    if (!rgb) return
    if (minDistance > 0 && parsed.some((existing) => colorDistance(existing, rgb) < minDistance)) {
      return
    }
    palette.push(color)
    parsed.push(rgb)
  }

  for (const token of tokens) push(token, 24)
  if (palette.length >= minSize) return palette

  // 新色沿用主题语义色的中位饱和度，并按底色明暗选亮度，避免跳出主题气质
  const saturations = parsed.map((rgb) => rgbToHsl(rgb)[1]).sort((a, b) => a - b)
  const saturation = Math.min(
    0.56,
    Math.max(0.12, saturations[Math.floor(saturations.length / 2)] ?? 0.4)
  )
  const surfaceRgb = parseColorToRgb(surface)
  const darkSurface = surfaceRgb
    ? (surfaceRgb[0] * 0.2126 + surfaceRgb[1] * 0.7152 + surfaceRgb[2] * 0.0722) / 255 < 0.4
    : false
  const lightness = darkSurface ? 0.64 : 0.5
  const hues = parsed
    .map((rgb) => rgbToHsl(rgb))
    .filter(([, sat]) => sat > 0.08)
    .map(([hue]) => hue)

  for (let step = 0; step < minSize * 2 && palette.length < minSize; step++) {
    const hue = largestHueGap(hues)
    hues.push(hue)
    const level = lightness + (step % 2 === 0 ? 0 : -0.08)
    push(hslToHex(hue, saturation, level), 18)
  }
  return palette
}

export function resolveChartTheme(style: CSSStyleDeclaration): ChartTheme {
  const primary = readVar(style, '--u-color-primary', style.color)
  const info = readVar(style, '--u-color-info', primary)
  const success = readVar(style, '--u-color-success', info)
  const warning = readVar(style, '--u-color-warning', primary)
  const danger = readVar(style, '--u-color-danger', style.color)
  const title = readVar(style, '--u-text-color-title', style.color)
  const main = readVar(style, '--u-text-color-main', title)
  const second = readVar(style, '--u-text-color-second', main)
  const border = readVar(style, '--u-border-color', second)
  const borderMuted = readVar(style, '--u-border-muted-color', border)
  const surface = readVar(style, '--u-bg-color-top', '#ffffff')
  const radius = Number.parseFloat(readVar(style, '--u-radius-default', '8')) || 8

  return {
    palette: buildChartPalette([primary, warning, info, success, danger], surface),
    text: { title, main, second },
    surface,
    grid: withAlpha(border, 0.9),
    zeroLine: borderMuted,
    border: borderMuted,
    fontFamily: style.fontFamily || readVar(style, '--u-font-family', 'sans-serif'),
    radius: Math.min(Math.max(radius, 2), 12)
  }
}
