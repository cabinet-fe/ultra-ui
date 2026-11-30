import type { RGBColor } from './type'

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)))
}

/**
 * 解析颜色字符串为 RGB 三元组，支持：
 * - `#RGB` / `#RGBA` / `#RRGGBB` / `#RRGGBBAA`
 * - `rgb(r, g, b)` / `rgba(r, g, b, a)` / `rgb(r g b)` / `rgb(r g b / a)`
 * 非法或无法静态解析的值（如 `var(--u-*)`、`transparent`）返回 `null`
 */
export function parseColorToRgb(color: string): RGBColor | null {
  const trimmed = color.trim()
  if (!trimmed) return null

  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1)
    if (/^[0-9a-fA-F]{3,4}$/.test(hex)) {
      return [
        parseInt(hex[0]! + hex[0]!, 16),
        parseInt(hex[1]! + hex[1]!, 16),
        parseInt(hex[2]! + hex[2]!, 16)
      ]
    }
    if (/^[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?$/.test(hex)) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16)
      ]
    }
    return null
  }

  const rgbMatch = /^rgba?\(\s*([^)]+)\s*\)$/i.exec(trimmed)
  if (!rgbMatch) return null

  const body = rgbMatch[1]!.split('/')[0]!.trim()
  const parts = body.includes(',') ? body.split(',') : body.split(/\s+/)
  if (parts.length < 3) return null

  const r = Number(parts[0]!.trim())
  const g = Number(parts[1]!.trim())
  const b = Number(parts[2]!.trim())
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return null

  return [clampByte(r), clampByte(g), clampByte(b)]
}

/** 将可解析颜色转为 CSS RGB 三元组字符串 `'r, g, b'`，不可解析返回 `null` */
export function colorToRgbString(color: string): string | null {
  const rgb = parseColorToRgb(color)
  return rgb ? `${rgb[0]}, ${rgb[1]}, ${rgb[2]}` : null
}

export function HEXToRGB(color: string): RGBColor {
  return parseColorToRgb(color) ?? [0, 0, 0]
}

/**
 * 颜色线性混合；若任一输入无法解析为 RGB，则安全返回 `color1`（绝不产出 `NaN`）。
 * @param color1 - 第一个颜色
 * @param color2 - 第二个颜色
 * @param ratio - 混合比例，取值范围为 0 到 1
 */
export function mixColor(color1: string, color2: string, ratio: number): string {
  if (ratio > 1 || ratio < 0) throw new Error('ratio的值在0-1之间')
  const color1RGB = parseColorToRgb(color1)
  const color2RGB = parseColorToRgb(color2)
  if (!color1RGB || !color2RGB) return color1

  const color1Ratio = 1 - ratio

  return (
    '#' +
    color1RGB
      .map((n, i) => {
        const hex = clampByte(Math.floor(color1Ratio * n + color2RGB[i]! * ratio)).toString(16)
        return hex.length === 1 ? '0' + hex : hex
      })
      .join('')
  )
}

/** 将颜色转为指定不透明度百分比的 `rgba()`；不可解析时原样返回 */
export function hexWithAlpha(hex: string, alphaPercent: number): string {
  const rgb = parseColorToRgb(hex)
  if (!rgb) return hex
  const alpha = Math.round((alphaPercent / 100) * 1000) / 1000
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
}

/** 别名：`ratio` 为 0–1 时不透明度（0.08 → 8%） */
export function mixColorWithAlpha(color: string, ratio: number): string {
  return hexWithAlpha(color, ratio * 100)
}

/** 剥离 `#RRGGBBAA` 的 alpha 通道，返回 `#RRGGBB` */
export function hexRgbOnly(hex: string): `#${string}` {
  const normalized = hex.replace(/^#/, '')
  if (normalized.length === 8) {
    return `#${normalized.slice(0, 6)}` as `#${string}`
  }
  return hex as `#${string}`
}

/** 校验是否为 hex 颜色（`#RGB` 或 `#RRGGBB`） */
export function isHexColor(value: string): value is `#${string}` {
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value)
}

export function defineBySize(
  variable: Record<'small' | 'default' | 'large', number>
): Record<'small' | 'default' | 'large', number> {
  return variable
}

/**
 * 引用全局主题 CSS 变量（`--u-*` 命名空间）
 * @param prop - 与 Theme 结构对应的连字符路径，如 `text-color-title`、`bg-color-hover`
 */
export function cssVar(prop: string): string {
  return `var(--u-${prop})`
}
