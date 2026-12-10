import type { Theme } from './type'
import { UITheme, type UIThemeOptions } from './ui-theme'

/** 创建静态预设主题（不开启深层 watch，派生时再按需开启） */
export function createTheme(theme: Theme, options: Omit<UIThemeOptions, 'reactive'> = {}): UITheme {
  return new UITheme(theme, { ...options, reactive: false })
}
