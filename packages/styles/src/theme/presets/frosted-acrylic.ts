import { createTheme } from '../create-theme'
import type { Theme } from '../type'

/** 磨砂亚克力（冷雾蓝底 + 半透明光学白玻璃 + 光学钴蓝，层叠高光切边） */
const theme: Theme = {
  color: {
    primary: '#1B5CE6',
    success: '#187953',
    warning: '#96551F',
    danger: '#C93445',
    info: '#4C7E9E',
    disabled: '#DCE5F0',
    default: '#DCE5F0',
    onPrimary: '#FFFFFF'
  },

  bg: {
    color: {
      bottom: '#E8EEF5',
      middle: '#F3F6FA',
      top: '#FFFFFF',
      hover: '#DCE5F0',
      black: '#16212B'
    },
    surfaceAlpha: { middle: 46, top: 68 },
    filter: { blur: 'blur(18px)', saturate: 'saturate(160%)' }
  },

  // color 用于表格/分割线等结构分隔（保持亚克力通透感）；mutedColor 用于表单控件描边（保持清晰轮廓）
  border: {
    color: 'rgb(22 33 43 / 0.1)',
    mutedColor: 'rgb(22 33 43 / 0.18)',
    width: 1,
    style: 'solid'
  },

  'text-color': {
    title: '#16212B',
    main: '#16212B',
    placeholder: '#7B8C9E',
    second: '#4C5D6E',
    assist: '#7B8C9E',
    disabled: '#7B8C9E',
    white: '#FFFFFF'
  },

  radius: { small: 8, default: 12, large: 18 },

  'form-component-height': { small: 28, default: 32, large: 38 },

  'font-family': "'Geist Variable', 'Noto Sans SC Variable', 'PingFang SC', sans-serif",
  'font-family-display':
    "'Outfit Variable', 'Plus Jakarta Sans Variable', 'Noto Sans SC Variable', sans-serif",
  'font-family-label': "'Geist Mono Variable', 'Noto Sans SC Variable', monospace",
  'font-weight-title': 500,
  'font-weight-body': 400,

  'font-size-title': { small: 14, default: 16, large: 18 },
  'font-size-main': { small: 12, default: 14, large: 16 },
  'font-size-assist': { small: 11, default: 12, large: 13 },

  shadow: {
    color: 'rgb(22 33 43 / 0.12)',
    x: 0,
    y: 18,
    blur: 40,
    spread: -22,
    emboss: 'none',
    sm: 'inset 0 1px 0 rgb(255 255 255 / 0.92), inset 0 0 0 1px rgb(255 255 255 / 0.4), 0 18px 40px -22px rgb(22 33 43 / 0.16)',
    lg: 'inset 0 1px 0 rgb(255 255 255 / 0.96), inset 0 0 0 1px rgb(255 255 255 / 0.5), 0 28px 56px -24px rgb(22 33 43 / 0.22)'
  },

  transition: {
    fast: '180ms',
    normal: '280ms',
    slow: '420ms',
    ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
    easeOut: 'cubic-bezier(0.22, 1, 0.36, 1)'
  },

  gap: { small: 6, default: 8, large: 12 },

  breakpoint: { xs: 600, sm: 960, md: 1280, lg: 1920 },

  button: { radius: 999 },
  tag: { radius: 999 },
  segment: { radius: 999 },
  card: { radius: 12, 'padding-small': 12, 'padding-default': 14, 'padding-large': 16 },
  nav: { variant: 'light' }
}

export const frostedAcrylicTheme = createTheme(theme, {
  series: 'light',
  loadFonts: () => import('../font-loaders/frosted-acrylic')
})
