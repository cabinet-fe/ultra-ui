import { compileString, NodePackageImporter } from 'sass-embedded'
import { describe, expect, it } from 'vite-plus/test'

const css = compileString("@use '../style';", {
  syntax: 'scss',
  url: new URL('./__test__.scss', import.meta.url),
  // 入口目录只用于非磁盘源码里的 pkg: 引用；这里的 pkg: 都写在磁盘上的 style.scss 里，按该文件所在目录解析
  importers: [new NodePackageImporter('.')]
}).css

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

const NESTED_PARENTS = [
  'u-card',
  'u-dialog',
  'u-drawer',
  'u-message-confirm__box',
  'u-dropdown__content',
  'u-tip__content'
]

describe('UCard 样式', () => {
  it('顶层走毛玻璃表面：半透明底色 + 主题滤镜成对出现', () => {
    expect(declarations('.u-card')).toMatchObject({
      'background-color': 'var(--u-bg-surface-top)',
      'backdrop-filter': 'var(--u-bg-filter)',
      '-webkit-backdrop-filter': 'var(--u-bg-filter)'
    })
  })

  it.each(NESTED_PARENTS)('嵌套在 .%s 内时背景与滤镜一起回落成不透明', (parent) => {
    // 只关滤镜会留下 90% 半透明的表面色，渲染成「只有透明、没有磨砂」的平色块
    expect(declarations(`.${parent} .u-card`)).toEqual({
      'background-color': 'var(--u-bg-color-top)',
      'backdrop-filter': 'none',
      '-webkit-backdrop-filter': 'none'
    })
  })

  it('标题区与操作区默认与卡面同色，用主题分隔线划分结构', () => {
    expect(declarations('.u-card__header')).toMatchObject({
      'background-color': 'var(--u-card-header-bg, transparent)',
      'border-bottom': 'var(--u-border)',
      color: 'var(--u-text-color-title)'
    })
    expect(declarations('.u-card__action')).toMatchObject({
      'background-color': 'var(--u-card-action-bg, transparent)',
      'border-top': 'var(--u-border)'
    })
  })

  it('integrate 下移除标题区与操作区分隔线', () => {
    expect(declarations('.u-card.is-integrate > .u-card__header')).toMatchObject({
      'padding-bottom': '0',
      'border-bottom': 'none'
    })
    expect(declarations('.u-card.is-integrate > .u-card__action')).toMatchObject({
      'border-top': 'none'
    })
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
    expect(beam.filter).toBe(
      'drop-shadow(0 0 3px rgba(var(--u-card-beam-rgb, var(--u-color-primary-rgb)), 0.55))'
    )
    expect(beam.animation).toBeUndefined()
  })

  it('hover 时淡入并启动环绕，覆盖变量可调颜色、线宽与转速', () => {
    expect(declarations('.u-card.is-hover-beam:hover::before')).toMatchObject({
      opacity: '1',
      animation: 'u-border-beam var(--u-card-beam-duration, 2.4s) linear infinite'
    })
    expect(declarations('.u-card.is-hover-beam::before')!.transition).toBe(
      'opacity var(--u-transition-normal) var(--u-transition-ease)'
    )
  })

  it('减少动态效果偏好下停止旋转', () => {
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.u-card\.is-hover-beam:hover::before \{\s*animation: none;/
    )
  })
})
