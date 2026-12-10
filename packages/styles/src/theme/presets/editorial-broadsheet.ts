import { createTheme } from '../create-theme'
import type { Theme } from '../type'

/** 大报社论（微黄新闻纸 + 纯黑油墨 + 极细通栏线，高对比衬线标题与多栏紧凑正文） */
const theme: Theme = {
  color: {
    primary: '#111110',
    onPrimary: '#F6F2E8',
    success: '#2F6B3C',
    warning: '#8A5A10',
    danger: '#A3241B',
    info: '#34567A',
    disabled: '#DCD4C1',
    default: '#DCD4C1'
  },

  bg: {
    color: {
      bottom: '#F2EDE1',
      middle: '#E9E3D4',
      top: '#F8F4EA',
      hover: '#DCD4C1',
      black: '#111110'
    },
    filter: { blur: 'blur(12px)', saturate: 'saturate(150%)' }
  },

  border: { color: '#111110', mutedColor: '#111110', width: 1, style: 'solid' },

  'text-color': {
    title: '#111110',
    main: '#111110',
    placeholder: '#7A7468',
    second: '#4B4740',
    assist: '#7A7468',
    disabled: '#7A7468',
    white: '#F6F2E8'
  },

  radius: { small: 0, default: 0, large: 0 },

  'form-component-height': { small: 28, default: 32, large: 38 },

  'font-family': "'Crimson Pro Variable', 'Noto Serif SC Variable', 'Songti SC', serif",
  'font-family-display':
    "'Playfair Display Variable', 'Noto Serif SC Variable', 'Songti SC', serif",
  'font-family-label':
    "'Archivo Narrow Variable', 'Noto Sans SC Variable', 'PingFang SC', sans-serif",
  'font-weight-title': 700,
  'font-weight-body': 400,

  'font-size-title': { small: 14, default: 16, large: 18 },
  'font-size-main': { small: 12, default: 14, large: 16 },
  'font-size-assist': { small: 11, default: 12, large: 13 },

  shadow: {
    color: 'rgba(17, 17, 16, 0.12)',
    x: 0,
    y: 2,
    blur: 8,
    spread: -2,
    emboss: 'none',
    sm: 'none',
    lg: 'none'
  },

  transition: {
    fast: '110ms',
    normal: '180ms',
    slow: '280ms',
    ease: 'cubic-bezier(0.2, 0, 0, 1)',
    easeOut: 'cubic-bezier(0.2, 0, 0, 1)'
  },

  gap: { small: 6, default: 8, large: 12 },

  breakpoint: { xs: 600, sm: 960, md: 1280, lg: 1920 },

  button: { radius: 0 },
  tag: { radius: 0 },
  segment: { radius: 0 },
  card: { radius: 0, 'padding-small': 8, 'padding-default': 10, 'padding-large': 12 },
  nav: { variant: 'light' }
}

export const editorialBroadsheetTheme = createTheme(theme, {
  series: 'light',
  loadFonts: () => import('../font-loaders/editorial-broadsheet')
})
