import { createTheme } from '../create-theme'
import type { Theme } from '../type'

/** 宽幕夜映（放映厅深黑 + 钨丝炽橙 + 变形镜冰青，宽银幕影院美学） */
const theme: Theme = {
  color: {
    primary: '#F26B3A',
    success: '#4CC99E',
    warning: '#F26B3A',
    danger: '#E85D5D',
    info: '#7EE8EF',
    disabled: '#232B36',
    default: '#232B36',
    onPrimary: '#0E0705'
  },

  bg: {
    color: {
      bottom: '#090B0E',
      middle: '#181E26',
      top: '#11151B',
      hover: '#232B36',
      black: '#050608'
    },
    filter: { blur: 'blur(12px)', saturate: 'saturate(150%)' }
  },

  border: { color: '#28323F', mutedColor: '#28323F', width: 1, style: 'solid' },

  'text-color': {
    title: '#F3EFE8',
    main: '#F3EFE8',
    placeholder: '#687382',
    second: '#A0AAB8',
    assist: '#687382',
    disabled: '#687382',
    white: '#F3EFE8'
  },

  radius: { small: 2, default: 2, large: 2 },

  'form-component-height': { small: 28, default: 32, large: 38 },

  'font-family': "'Jost Variable', 'Noto Sans SC Variable', 'PingFang SC', sans-serif",
  'font-family-display': "'Bodoni Moda Variable', 'Noto Serif SC Variable', serif",
  'font-family-label': "'Azeret Mono Variable', 'Noto Sans SC Variable', monospace",
  'font-weight-title': 500,
  'font-weight-body': 400,

  'font-size-title': { small: 14, default: 16, large: 18 },
  'font-size-main': { small: 12, default: 14, large: 16 },
  'font-size-assist': { small: 11, default: 12, large: 13 },

  shadow: {
    color: 'rgba(3, 5, 8, 0.9)',
    x: 0,
    y: 22,
    blur: 54,
    spread: -26,
    emboss: 'none',
    sm: '0 22px 54px -26px rgba(3, 5, 8, 0.9)',
    lg: '0 32px 80px -24px rgba(3, 5, 8, 0.96)'
  },

  transition: {
    fast: '180ms',
    normal: '360ms',
    slow: '720ms',
    ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
    easeOut: 'cubic-bezier(0.22, 1, 0.36, 1)'
  },

  gap: { small: 6, default: 8, large: 12 },

  breakpoint: { xs: 600, sm: 960, md: 1280, lg: 1920 },

  button: { radius: 2 },
  tag: { radius: 2 },
  segment: { radius: 2 },
  card: { radius: 2, 'padding-small': 10, 'padding-default': 12, 'padding-large': 14 },
  nav: { variant: 'dark' }
}

export const cinemaScopeTheme = createTheme(theme, {
  series: 'dark',
  loadFonts: () => import('../font-loaders/cinema-scope')
})
