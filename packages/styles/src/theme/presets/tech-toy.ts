import { createTheme } from '../create-theme'
import type { Theme } from '../type'

/** 潮流机玩（暗黑防撕裂炭底 + 酸性信号绿 + 工业洗水标，深色潮牌机能风） */
const theme: Theme = {
  color: {
    primary: '#5CE635',
    success: '#47D674',
    warning: '#D8F53E',
    danger: '#F25757',
    info: '#4FB3D9',
    disabled: '#252E29',
    default: '#252E29',
    onPrimary: '#081405'
  },

  bg: {
    color: {
      bottom: '#0A0C0B',
      middle: '#1B211E',
      top: '#131715',
      hover: '#252E29',
      black: '#040605'
    },
    filter: { blur: 'blur(12px)', saturate: 'saturate(150%)' }
  },

  border: { color: '#36423B', mutedColor: '#36423B', width: 1, style: 'solid' },

  'text-color': {
    title: '#EEF4EF',
    main: '#EEF4EF',
    placeholder: '#647068',
    second: '#9CA8A0',
    assist: '#647068',
    disabled: '#647068',
    white: '#EEF4EF'
  },

  radius: { small: 2, default: 3, large: 4 },

  'form-component-height': { small: 28, default: 32, large: 38 },

  'font-family': "'Space Grotesk Variable', 'Noto Sans SC Variable', 'PingFang SC', sans-serif",
  'font-family-display': "'Anton', 'Archivo Variable', 'Noto Sans SC Variable', sans-serif",
  'font-family-label': "'IBM Plex Mono', 'Noto Sans SC Variable', monospace",
  'font-weight-title': 400,
  'font-weight-body': 400,

  'font-size-title': { small: 14, default: 16, large: 18 },
  'font-size-main': { small: 12, default: 14, large: 16 },
  'font-size-assist': { small: 11, default: 12, large: 13 },

  shadow: {
    color: 'rgba(4, 6, 5, 0.85)',
    x: 0,
    y: 2,
    blur: 0,
    spread: 0,
    emboss: 'inset 0 1px 0 rgb(255 255 255 / 0.16), 0 3px 0 #040605',
    sm: '0 2px 0 #36423B, 0 14px 32px -18px rgb(0 0 0 / 0.85)',
    lg: '0 6px 0 #040605, 0 22px 44px -16px rgb(0 0 0 / 0.92)'
  },

  transition: {
    fast: '110ms',
    normal: '210ms',
    slow: '360ms',
    ease: 'cubic-bezier(0.2, 0.9, 0.25, 1)',
    easeOut: 'cubic-bezier(0.2, 0.9, 0.25, 1)'
  },

  gap: { small: 6, default: 8, large: 12 },

  breakpoint: { xs: 600, sm: 960, md: 1280, lg: 1920 },

  button: { radius: 3 },
  tag: { radius: 3 },
  segment: { radius: 3 },
  card: { radius: 4, 'padding-small': 10, 'padding-default': 12, 'padding-large': 14 },
  nav: { variant: 'dark' }
}

export const techToyTheme = createTheme(theme, {
  series: 'dark',
  loadFonts: () => import('../font-loaders/tech-toy')
})
