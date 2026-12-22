import { themePresets } from '@veltra/styles/theme'
import { describe, expect, it } from 'vite-plus/test'

import { buildChartPalette, resolveChartTheme, withAlpha } from './stats-chart-theme'

describe('stats-chart-theme', () => {
  it.each(themePresets)('$value 补色后至少 10 个互不重复的系列色且首色为主色', ({ theme }) => {
    const t = theme.theme
    const colors = t.color
    const palette = buildChartPalette(
      [colors.primary, colors.warning, colors.info, colors.success, colors.danger],
      t.bg.color.top
    )
    expect(palette.length).toBeGreaterThanOrEqual(10)
    expect(new Set(palette).size).toBe(palette.length)
    expect(palette[0]).toBe(colors.primary)
  })

  it('主题 token 解析为图表颜色，缺失 token 回落到文案色', () => {
    const vars: Record<string, string> = {
      '--u-color-primary': '#2563eb',
      '--u-color-warning': '#d97706',
      '--u-color-info': '#0891b2',
      '--u-color-success': '#16a34a',
      '--u-color-danger': '#dc2626',
      '--u-text-color-title': '#18181b',
      '--u-text-color-second': '#71717a',
      '--u-border-color': '#e4e4e7',
      '--u-bg-color-top': '#ffffff'
    }
    const style = {
      color: 'rgb(63, 63, 70)',
      fontFamily: 'sans-serif',
      getPropertyValue: (name: string) => vars[name] ?? ''
    } as CSSStyleDeclaration

    const chartTheme = resolveChartTheme(style)
    expect(chartTheme.palette[0]).toBe('#2563eb')
    expect(chartTheme.text).toEqual({ title: '#18181b', main: '#18181b', second: '#71717a' })
    expect(chartTheme.radius).toBe(8)
    expect(chartTheme.fontFamily).toBe('sans-serif')
  })

  it('withAlpha 仅处理可解析颜色', () => {
    expect(withAlpha('#ff0000', 0.5)).toBe('rgba(255, 0, 0, 0.5)')
    expect(withAlpha('currentColor', 0.5)).toBe('currentColor')
  })
})
