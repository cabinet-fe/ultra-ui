import { createTheme } from '../create-theme'
import type { Theme } from '../type'

/** 午后暖纸（暖棉纸 + 焦柿红 + 编辑部衬线，冬日斜光） */
const theme: Theme = {
  color: {
    primary: '#B84A27',
    success: '#4F6E48',
    warning: '#8F5A14',
    danger: '#AC3E34',
    info: '#4F6B78',
    disabled: '#E9E0D1',
    default: '#E9E0D1',
    onPrimary: '#FFFDF9'
  },

  bg: {
    color: {
      bottom: '#FAF7F2',
      middle: '#F3EDE3',
      top: '#FFFDF9',
      hover: '#E9E0D1',
      black: '#2C231D'
    },
    filter: { blur: 'blur(12px)', saturate: 'saturate(150%)' }
  },

  border: { color: '#E2D7C5', mutedColor: '#E2D7C5', width: 1, style: 'solid' },

  'text-color': {
    title: '#2C231D',
    main: '#2C231D',
    placeholder: '#948477',
    second: '#66584D',
    assist: '#948477',
    disabled: '#948477',
    white: '#FFFDF9'
  },

  radius: { small: 8, default: 10, large: 16 },

  'form-component-height': { small: 28, default: 32, large: 38 },

  'font-family': "'DM Sans Variable', 'Noto Sans SC Variable', 'PingFang SC', sans-serif",
  'font-family-display': "'Instrument Serif', 'Noto Serif SC Variable', serif",
  'font-family-label': "'DM Sans Variable', 'Noto Sans SC Variable', 'PingFang SC', sans-serif",
  'font-weight-title': 400,
  'font-weight-body': 400,

  'font-size-title': { small: 14, default: 16, large: 18 },
  'font-size-main': { small: 12, default: 14, large: 16 },
  'font-size-assist': { small: 11, default: 12, large: 13 },

  shadow: {
    color: 'rgba(44, 35, 29, 0.16)',
    x: 0,
    y: 10,
    blur: 28,
    spread: -14,
    emboss: 'none',
    sm: '0 10px 28px -14px rgba(44, 35, 29, 0.10), 0 1px 2px rgba(44, 35, 29, 0.04)',
    lg: '0 24px 48px -18px rgba(44, 35, 29, 0.16)'
  },

  transition: {
    fast: '160ms',
    normal: '280ms',
    slow: '480ms',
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

export const warmPaperTheme = createTheme(theme, {
  series: 'light',
  loadFonts: () => import('../font-loaders/warm-paper')
})
