import { compileString, NodePackageImporter } from 'sass-embedded'
import { describe, expect, it } from 'vite-plus/test'

const css = compileString("@use '../style';", {
  syntax: 'scss',
  url: new URL('./__test__.scss', import.meta.url),
  // 入口目录只用于非磁盘源码里的 pkg: 引用；这里的 pkg: 都写在磁盘上的 style.scss 里，按该文件所在目录解析
  importers: [new NodePackageImporter('.')]
}).css

/** 折叠空白后的 CSS，用于对整条选择器做字符串断言（:where() 里的逗号会让 declarations() 误拆） */
const flatCss = css.replace(/\s+/g, ' ')

/** 取包含指定选择器的那条规则的声明表（允许选择器组）；没命中时为 undefined */
function declarations(selector: string): Record<string, string> | undefined {
  const source = css.replace(/@charset[^;]*;/, '').replace(/\/\*[\s\S]*?\*\//g, '')
  const rule = source.matchAll(/([^{}]+)\{([^}]*)\}/g)
  for (const [, selectors, body] of rule) {
    const hit = selectors
      .split(',')
      .map((part) => part.trim())
      .includes(selector)
    if (!hit) continue

    return Object.fromEntries(
      body
        .split(';')
        .map((declaration) => declaration.trim())
        .filter(Boolean)
        .map((declaration) => {
          const colon = declaration.indexOf(':')
          return [declaration.slice(0, colon), declaration.slice(colon + 1).trim()]
        })
    )
  }

  return undefined
}

const NESTED_GLASS_DECLS = {
  '--u-glass-nested-filter': 'none',
  '--u-glass-nested-bg': 'var(--u-bg-color-top)'
}

describe('UCard 样式', () => {
  it('顶层走毛玻璃表面：嵌套降级变量兜底到主题表面与滤镜', () => {
    expect(declarations('.u-card')).toMatchObject({
      'background-color': 'var(--u-glass-nested-bg, var(--u-bg-surface-top))',
      'backdrop-filter': 'var(--u-glass-nested-filter, var(--u-bg-filter))',
      '-webkit-backdrop-filter': 'var(--u-glass-nested-filter, var(--u-bg-filter))'
    })
  })

  it('直接子元素继承嵌套降级状态，内层玻璃回落为页面顶层实底', () => {
    // 只关滤镜会留下 90% 半透明的表面色，渲染成「只有透明、没有磨砂」的平色块
    expect(declarations('.u-card > *')).toEqual(NESTED_GLASS_DECLS)
  })

  it('不再枚举父容器类名做嵌套回落', () => {
    expect(flatCss).not.toContain('.u-card .u-card')
    expect(flatCss).not.toContain('.u-dialog .u-card')
    expect(flatCss).not.toContain('.u-dropdown__content .u-card')
  })

  it.each(['small', 'default', 'large'])('size=%s 的内边距与区块间距挂在根节点变量上', (size) => {
    expect(declarations(`.u-card--${size}`)).toMatchObject({
      [`--u-card-padding`]: `var(--u-card-padding-${size}, var(--u-gap-${size}))`,
      [`--u-card-gap`]: `var(--u-gap-${size})`,
      padding: 'var(--u-card-padding)'
    })
  })

  it('标题区 / 操作区不画分隔线、不分底色', () => {
    expect(declarations('.u-card__header')).toEqual({
      color: 'var(--u-text-color-title)',
      'font-family': 'var(--u-font-family-display, var(--u-font-family))',
      'font-weight': 'var(--u-font-weight-title, 600)'
    })
    expect(declarations('.u-card__action')).toEqual({
      display: 'flex',
      'align-items': 'center',
      gap: 'var(--u-gap-default)'
    })
  })

  it('区块之间只留间距，且权重压到 0 便于业务侧覆写', () => {
    expect(flatCss).toContain(
      ':where(.u-card__header, .u-card__content, .u-card__action):not(:first-child) { margin-top: var(--u-card-gap); }'
    )
    // Sass 会给 :where() 里的首个选择器补父级前缀，那样权重就变成 (0, 2, 0) 了
    expect(flatCss).not.toContain('.u-card :where(')
  })

  it('封面抵消根节点内边距做通栏', () => {
    expect(declarations('.u-card__cover')).toMatchObject({
      margin: 'calc(-1 * var(--u-card-padding)) calc(-1 * var(--u-card-padding)) 0'
    })
  })

  it('操作区右对齐走 is-align-right，不再靠内联 text-align', () => {
    expect(declarations('.u-card__action.is-align-right')).toEqual({
      'justify-content': 'flex-end'
    })
  })

  it('integrate 只去掉阴影', () => {
    expect(declarations('.u-card.is-integrate')).toEqual({ 'box-shadow': 'none' })
  })

  it('hoverBeam 静止态只输出一个镂空伪元素，不启动动画', () => {
    expect(declarations('.u-card.is-hover-beam')).toMatchObject({
      position: 'relative',
      isolation: 'isolate'
    })

    const beam = declarations('.u-card.is-hover-beam::before')!
    expect(beam).toMatchObject({
      'border-radius': 'inherit',
      'pointer-events': 'none',
      'z-index': '2',
      padding: 'var(--u-card-beam-width, 1.5px)',
      opacity: '0',
      'mask-composite': 'exclude',
      '-webkit-mask-composite': 'xor'
    })
    expect(beam.background).toContain('conic-gradient(from var(--u-beam-angle, -90deg)')
    expect(beam.background).toContain('var(--u-color-on-primary')
    expect(beam.background).toContain('rgba(var(--u-card-beam-rgb, var(--u-color-primary-rgb)), 1)')
    // 彗星色标角度乘以 --u-beam-arc（可整体收拢），下层是静态底环
    expect(beam.background).toContain('calc(var(--u-beam-arc, 0) * 18deg)')
    expect(beam.background).toContain(
      'linear-gradient(rgba(var(--u-card-beam-rgb, var(--u-color-primary-rgb)), 0.32), rgba(var(--u-card-beam-rgb, var(--u-color-primary-rgb)), 0.32))'
    )
    expect(beam.filter).toBe(
      'drop-shadow(0 0 3px rgba(var(--u-card-beam-rgb, var(--u-color-primary-rgb)), 0.55))'
    )
    expect(beam.animation).toBeUndefined()
  })

  it('hover 时淡入并扫一圈后停在静态底环，覆盖变量可调颜色、线宽与时长', () => {
    expect(declarations('.u-card.is-hover-beam:hover::before')).toMatchObject({
      opacity: '1',
      animation: 'u-border-beam var(--u-card-beam-duration, 1.2s) cubic-bezier(0.33, 1, 0.68, 1) 1'
    })
    expect(declarations('.u-card.is-hover-beam::before')!.transition).toBe(
      'opacity var(--u-transition-normal) var(--u-transition-ease)'
    )
  })

  it('减少动态效果偏好下不扫光，只留静态底环', () => {
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.u-card\.is-hover-beam:hover::before \{\s*animation: none;/
    )
  })
})
