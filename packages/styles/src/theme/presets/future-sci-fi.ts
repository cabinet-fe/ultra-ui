import { createTheme } from '../create-theme'
import type { Theme } from '../type'

/** 未来科幻（深渊青黑 + 全息青绿 + 黑客渗透终端，蓝绿光学 HUD） */
const theme: Theme = {
  color: {
    primary: '#19E6CC',
    success: '#2EE696',
    warning: '#F2C14E',
    danger: '#FF5C77',
    info: '#4A9EFF',
    disabled: '#122E36',
    default: '#122E36',
    onPrimary: '#021614'
  },

  bg: {
    color: {
      bottom: '#030B0D',
      middle: '#0B2026',
      top: '#07161A',
      hover: '#122E36',
      black: '#020708'
    },
    filter: { blur: 'blur(12px)', saturate: 'saturate(150%)' }
  },

  border: { color: '#1C4B56', mutedColor: '#1C4B56', width: 1, style: 'solid' },

  'text-color': {
    title: '#E4FBF8',
    main: '#E4FBF8',
    placeholder: '#4A7A7E',
    second: '#82B8B8',
    assist: '#4A7A7E',
    disabled: '#4A7A7E',
    white: '#E4FBF8'
  },

  radius: { small: 2, default: 2, large: 4 },

  'form-component-height': { small: 28, default: 32, large: 38 },

  'font-family': "'Chakra Petch', 'Noto Sans SC Variable', 'PingFang SC', sans-serif",
  'font-family-display': "'Oxanium Variable', 'Chakra Petch', 'Noto Sans SC Variable', sans-serif",
  'font-family-label':
    "'JetBrains Mono Variable', 'Share Tech Mono', 'Noto Sans SC Variable', monospace",
  'font-weight-title': 700,
  'font-weight-body': 500,

  'font-size-title': { small: 14, default: 16, large: 18 },
  'font-size-main': { small: 12, default: 14, large: 16 },
  'font-size-assist': { small: 11, default: 12, large: 13 },

  shadow: {
    color: 'rgba(3, 11, 13, 0.9)',
    x: 0,
    y: 18,
    blur: 40,
    spread: -20,
    emboss: '0 0 0 1px rgb(25 230 204 / 0.28), 0 0 18px -6px rgb(25 230 204 / 0.42)',
    sm: '0 0 24px -10px rgb(25 230 204 / 0.22), 0 18px 40px -20px rgb(0 0 0 / 0.92)',
    lg: '0 0 32px -6px rgb(25 230 204 / 0.34), 0 24px 52px -18px rgb(0 0 0 / 0.96)'
  },

  transition: {
    fast: '110ms',
    normal: '220ms',
    slow: '420ms',
    ease: 'cubic-bezier(0.16, 1, 0.3, 1)',
    easeOut: 'cubic-bezier(0.16, 1, 0.3, 1)'
  },

  gap: { small: 6, default: 8, large: 12 },

  breakpoint: { xs: 600, sm: 960, md: 1280, lg: 1920 },

  button: { radius: 2 },
  tag: { radius: 2 },
  segment: { radius: 2 },
  card: { radius: 4, 'padding-small': 10, 'padding-default': 12, 'padding-large': 14 },
  nav: { variant: 'dark' }
}

export const futureSciFiTheme = createTheme(theme, {
  series: 'dark',
  loadFonts: () => import('../font-loaders/future-sci-fi')
})
