import { createTheme } from '../create-theme'
import type { Theme } from '../type'

/** 深夜爵士（黑胶炭黑 + 胡桃木 + 暖钨丝琥珀，打烊前的唱片行） */
const theme: Theme = {
  color: {
    primary: '#E0A046',
    success: '#8FBF8A',
    warning: '#E0A046',
    danger: '#E2705F',
    info: '#7FA6B8',
    disabled: '#33281F',
    default: '#33281F',
    onPrimary: '#1B130B'
  },

  bg: {
    color: {
      bottom: '#17120F',
      middle: '#2A211A',
      top: '#211A15',
      hover: '#33281F',
      black: '#0F0B09'
    },
    filter: { blur: 'blur(12px)', saturate: 'saturate(150%)' }
  },

  border: { color: '#46372A', mutedColor: '#46372A', width: 1, style: 'solid' },

  'text-color': {
    title: '#F2E7D8',
    main: '#F2E7D8',
    placeholder: '#94826D',
    second: '#B9A892',
    assist: '#94826D',
    disabled: '#94826D',
    white: '#F2E7D8'
  },

  radius: { small: 6, default: 8, large: 12 },

  'form-component-height': { small: 28, default: 32, large: 38 },

  'font-family': "'Karla Variable', 'Noto Sans SC Variable', 'PingFang SC', sans-serif",
  'font-family-display': "'Alegreya Variable', 'Noto Serif SC Variable', 'Songti SC', serif",
  'font-family-label': "'Chivo Mono Variable', 'Noto Sans SC Variable', monospace",
  'font-weight-title': 500,
  'font-weight-body': 400,

  'font-size-title': { small: 14, default: 16, large: 18 },
  'font-size-main': { small: 12, default: 14, large: 16 },
  'font-size-assist': { small: 11, default: 12, large: 13 },

  shadow: {
    color: 'rgba(0, 0, 0, 0.7)',
    x: 0,
    y: 18,
    blur: 40,
    spread: -18,
    emboss: 'inset 0 1px 0 rgba(255, 244, 224, 0.06)',
    sm: 'inset 0 1px 0 rgba(255, 244, 224, 0.04), 0 18px 40px -18px rgba(0, 0, 0, 0.7)',
    lg: '0 24px 48px -12px rgba(0, 0, 0, 0.75)'
  },

  transition: {
    fast: '180ms',
    normal: '320ms',
    slow: '560ms',
    ease: 'cubic-bezier(0.25, 0.8, 0.25, 1)',
    easeOut: 'cubic-bezier(0.25, 0.8, 0.25, 1)'
  },

  gap: { small: 6, default: 8, large: 12 },

  breakpoint: { xs: 600, sm: 960, md: 1280, lg: 1920 },

  button: { radius: 999 },
  tag: { radius: 999 },
  segment: { radius: 999 },
  card: { radius: 12, 'padding-small': 12, 'padding-default': 14, 'padding-large': 16 },
  nav: { variant: 'dark' }
}

export const midnightVinylTheme = createTheme(theme, {
  series: 'dark',
  loadFonts: () => import('../font-loaders/midnight-vinyl')
})
