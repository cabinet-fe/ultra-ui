import { createTheme } from '../create-theme'
import type { Theme } from '../type'

/** 热烈多巴胺（画廊奶白 + 电光撞色 + 锐利墨线 + 实体偏移硬影） */
const theme: Theme = {
  color: {
    primary: '#D6155F',
    success: '#1D8A4E',
    warning: '#C2450C',
    danger: '#C92E1C',
    info: '#1E4BFF',
    disabled: '#E6E1D3',
    default: '#E6E1D3',
    onPrimary: '#FFFFFF'
  },

  bg: {
    color: {
      bottom: '#FAF9F4',
      middle: '#F2EFE6',
      top: '#FFFFFF',
      hover: '#E6E1D3',
      black: '#18141E'
    },
    filter: { blur: 'blur(12px)', saturate: 'saturate(150%)' }
  },

  border: { color: '#18141E', mutedColor: '#18141E', width: 2, style: 'solid' },

  'text-color': {
    title: '#18141E',
    main: '#18141E',
    second: '#544D60',
    placeholder: '#847D92',
    assist: '#847D92',
    disabled: '#847D92',
    white: '#FFFFFF'
  },

  radius: { small: 8, default: 12, large: 16 },

  'form-component-height': { small: 28, default: 32, large: 38 },

  'font-family': "'Plus Jakarta Sans Variable', 'Noto Sans SC Variable', 'PingFang SC', sans-serif",
  'font-family-display':
    "'Syne Variable', 'Bricolage Grotesque Variable', 'Noto Sans SC Variable', sans-serif",
  'font-family-label':
    "'IBM Plex Mono', 'Plus Jakarta Sans Variable', 'Noto Sans SC Variable', monospace",
  'font-weight-title': 800,
  'font-weight-body': 400,

  'font-size-title': { small: 14, default: 16, large: 18 },
  'font-size-main': { small: 12, default: 14, large: 16 },
  'font-size-assist': { small: 11, default: 12, large: 13 },

  shadow: {
    color: '#18141E',
    x: 5,
    y: 5,
    blur: 0,
    spread: 0,
    emboss: '3px 3px 0 #18141E',
    sm: '5px 5px 0 #18141E',
    lg: '8px 8px 0 #18141E'
  },

  transition: {
    fast: '140ms',
    normal: '220ms',
    slow: '380ms',
    ease: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    easeOut: 'cubic-bezier(0.34, 1.56, 0.64, 1)'
  },

  gap: { small: 6, default: 8, large: 12 },

  breakpoint: { xs: 600, sm: 960, md: 1280, lg: 1920 },

  button: { radius: 999 },
  tag: { radius: 999 },
  segment: { radius: 999 },
  card: { radius: 12, 'padding-small': 10, 'padding-default': 12, 'padding-large': 14 },
  nav: { variant: 'dark' }
}

export const dopaminePopTheme = createTheme(theme, {
  series: 'light',
  loadFonts: () => import('../font-loaders/dopamine-pop')
})
