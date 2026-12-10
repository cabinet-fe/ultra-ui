import { createTheme } from '../create-theme'
import type { Theme } from '../type'

/** 新中式水墨（玉版生宣留白 + 松烟浓墨 + 朱砂闲章，宋刻清骨） */
const theme: Theme = {
  color: {
    primary: '#1F2B30',
    success: '#2E5B4C',
    warning: '#8A663E',
    danger: '#962E22',
    info: '#356B7A',
    disabled: '#DBE0DC',
    default: '#DBE0DC',
    onPrimary: '#FAFBF9'
  },

  bg: {
    color: {
      bottom: '#F4F6F4',
      middle: '#E9ECE9',
      top: '#FAFBF9',
      hover: '#DBE0DC',
      black: '#15191B'
    },
    filter: { blur: 'blur(12px)', saturate: 'saturate(150%)' }
  },

  border: { color: '#C4CBC6', mutedColor: '#C4CBC6', width: 1, style: 'solid' },

  'text-color': {
    title: '#15191B',
    main: '#15191B',
    placeholder: '#7D878C',
    second: '#4B555B',
    assist: '#7D878C',
    disabled: '#7D878C',
    white: '#FAFBF9'
  },

  radius: { small: 2, default: 2, large: 2 },

  'form-component-height': { small: 28, default: 32, large: 38 },

  'font-family': "'Noto Serif SC Variable', 'Songti SC', serif",
  'font-family-display': "'Noto Serif SC Variable', serif",
  'font-family-label': "'Noto Serif SC Variable', serif",
  'font-weight-title': 600,
  'font-weight-body': 400,

  'font-size-title': { small: 14, default: 16, large: 18 },
  'font-size-main': { small: 12, default: 14, large: 16 },
  'font-size-assist': { small: 11, default: 12, large: 13 },

  shadow: {
    color: 'rgba(27, 25, 22, 0.14)',
    x: 0,
    y: 2,
    blur: 24,
    spread: -12,
    emboss: 'none',
    sm: '0 2px 24px -12px rgb(27 25 22 / 0.08)',
    lg: '0 18px 42px -18px rgb(27 25 22 / 0.14)'
  },

  transition: {
    fast: '180ms',
    normal: '340ms',
    slow: '720ms',
    ease: 'cubic-bezier(0.33, 0, 0.2, 1)',
    easeOut: 'cubic-bezier(0.33, 0, 0.2, 1)'
  },

  gap: { small: 6, default: 8, large: 12 },

  breakpoint: { xs: 600, sm: 960, md: 1280, lg: 1920 },

  button: { radius: 2 },
  tag: { radius: 2 },
  segment: { radius: 2 },
  card: { radius: 2, 'padding-small': 10, 'padding-default': 12, 'padding-large': 14 },
  nav: { variant: 'light' }
}

export const inkWashTheme = createTheme(theme, {
  series: 'light',
  loadFonts: () => import('../font-loaders/ink-wash')
})
