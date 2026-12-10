import { createTheme } from '../create-theme'
import type { Theme } from '../type'

/** 柔雾奶油（奶油燕麦白 + 覆盆子红 + 柔雾陶瓷，甜点工作室晨光） */
const theme: Theme = {
  color: {
    primary: '#B33951',
    success: '#4D7A5E',
    warning: '#94621A',
    danger: '#BD3A3A',
    info: '#4C7E8C',
    disabled: '#EBDCD4',
    default: '#EBDCD4',
    onPrimary: '#FFFDFB'
  },

  bg: {
    color: {
      bottom: '#FBF6F3',
      middle: '#F4EAE5',
      top: '#FFFDFB',
      hover: '#EBDCD4',
      black: '#3A2522'
    },
    filter: { blur: 'blur(12px)', saturate: 'saturate(150%)' }
  },

  border: { color: '#E5D1C8', mutedColor: '#E5D1C8', width: 1.5, style: 'solid' },

  'text-color': {
    title: '#3A2522',
    main: '#3A2522',
    placeholder: '#A48781',
    second: '#725550',
    assist: '#A48781',
    disabled: '#A48781',
    white: '#FFFDFB'
  },

  radius: { small: 8, default: 12, large: 18 },

  'form-component-height': { small: 28, default: 32, large: 38 },

  'font-family': "'Plus Jakarta Sans Variable', 'Noto Sans SC Variable', 'PingFang SC', sans-serif",
  'font-family-display':
    "'Bricolage Grotesque Variable', 'Noto Sans SC Variable', 'PingFang SC', sans-serif",
  'font-family-label':
    "'Plus Jakarta Sans Variable', 'Noto Sans SC Variable', 'PingFang SC', sans-serif",
  'font-weight-title': 700,
  'font-weight-body': 400,

  'font-size-title': { small: 14, default: 16, large: 18 },
  'font-size-main': { small: 12, default: 14, large: 16 },
  'font-size-assist': { small: 11, default: 12, large: 13 },

  shadow: {
    color: 'rgba(84, 48, 42, 0.16)',
    x: 0,
    y: 18,
    blur: 42,
    spread: -18,
    emboss: 'inset 0 2px 0 rgb(255 255 255 / 0.65), 0 8px 18px -8px rgba(84, 48, 42, 0.16)',
    sm: 'inset 0 2px 0 rgb(255 255 255 / 0.75), 0 18px 42px -18px rgba(84, 48, 42, 0.14), 0 4px 12px -4px rgba(84, 48, 42, 0.06)',
    lg: 'inset 0 2px 0 rgb(255 255 255 / 0.8), 0 28px 60px -22px rgba(84, 48, 42, 0.2), 0 8px 20px -6px rgba(84, 48, 42, 0.08)'
  },

  transition: {
    fast: '180ms',
    normal: '320ms',
    slow: '540ms',
    ease: 'cubic-bezier(0.34, 1.45, 0.64, 1)',
    easeOut: 'cubic-bezier(0.34, 1.45, 0.64, 1)'
  },

  gap: { small: 6, default: 8, large: 12 },

  breakpoint: { xs: 600, sm: 960, md: 1280, lg: 1920 },

  button: { radius: 999 },
  tag: { radius: 999 },
  segment: { radius: 999 },
  card: { radius: 12, 'padding-small': 12, 'padding-default': 14, 'padding-large': 16 },
  nav: { variant: 'light' }
}

export const milkySoftTheme = createTheme(theme, {
  series: 'light',
  loadFonts: () => import('../font-loaders/milky-soft')
})
