import { createTheme } from '../create-theme'
import type { Theme } from '../type'

/** 暗室极简（暖炭近黑 + 银灰细线 + 衬线标题，只靠字阶与留白分层） */
const theme: Theme = {
  color: {
    primary: '#D9D5CE',
    success: '#9DB8A0',
    warning: '#B9A98F',
    danger: '#D97C70',
    info: '#8FA6B8',
    disabled: '#242220',
    default: '#242220',
    onPrimary: '#0C0B0A'
  },

  bg: {
    color: {
      bottom: '#0C0B0A',
      middle: '#1B1A18',
      top: '#141312',
      hover: '#242220',
      black: '#070706'
    },
    filter: { blur: 'blur(12px)', saturate: 'saturate(150%)' }
  },

  border: { color: '#3D3B37', mutedColor: '#3D3B37', width: 1, style: 'solid' },

  'text-color': {
    title: '#EDEAE5',
    main: '#EDEAE5',
    placeholder: '#807C76',
    second: '#A29E98',
    assist: '#807C76',
    disabled: '#807C76',
    white: '#EDEAE5'
  },

  radius: { small: 0, default: 0, large: 0 },

  'form-component-height': { small: 28, default: 32, large: 38 },

  'font-family': "'Inter Variable', 'Noto Sans SC Variable', 'PingFang SC', sans-serif",
  'font-family-display': "'Source Serif 4 Variable', 'Noto Serif SC Variable', 'Songti SC', serif",
  'font-family-label': "'Familjen Grotesk Variable', 'Noto Sans SC Variable', sans-serif",
  'font-weight-title': 300,
  'font-weight-body': 400,

  'font-size-title': { small: 14, default: 16, large: 18 },
  'font-size-main': { small: 12, default: 14, large: 16 },
  'font-size-assist': { small: 11, default: 12, large: 13 },

  shadow: {
    color: 'rgba(0, 0, 0, 0.6)',
    x: 0,
    y: 1,
    blur: 2,
    spread: 0,
    emboss: 'none',
    sm: '0 1px 2px rgba(0, 0, 0, 0.5)',
    lg: '0 16px 40px -12px rgba(0, 0, 0, 0.62)'
  },

  transition: {
    fast: '240ms',
    normal: '420ms',
    slow: '720ms',
    ease: 'cubic-bezier(0.16, 1, 0.3, 1)',
    easeOut: 'cubic-bezier(0.16, 1, 0.3, 1)'
  },

  gap: { small: 6, default: 8, large: 12 },

  breakpoint: { xs: 600, sm: 960, md: 1280, lg: 1920 },

  button: { radius: 0 },
  tag: { radius: 0 },
  segment: { radius: 0 },
  card: { radius: 0, 'padding-small': 12, 'padding-default': 14, 'padding-large': 16 },
  nav: { variant: 'dark' }
}

export const noirAtelierTheme = createTheme(theme, {
  series: 'dark',
  loadFonts: () => import('../font-loaders/noir-atelier')
})
