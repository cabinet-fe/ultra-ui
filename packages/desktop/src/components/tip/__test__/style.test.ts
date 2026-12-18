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

const PLACEMENTS = ['top', 'bottom', 'left', 'right'] as const

describe('UTip 样式', () => {
  it('气泡使用多层柔影与毛玻璃表面，不描边框', () => {
    const content = declarations('.u-tip__content')!
    expect(content).toMatchObject({
      'box-shadow': 'var(--u-tip-shadow, var(--tip-shadow))',
      'background-color': 'var(--u-glass-nested-bg, var(--u-bg-surface-top))',
      'backdrop-filter': 'var(--u-glass-nested-filter, var(--u-bg-filter))'
    })
    expect(content.border).toBeUndefined()
    expect(content['--tip-shadow']).toContain('0 0 1px rgba(var(--u-shadow-color-rgb), 0.14)')
    expect(content['--tip-shadow']).toContain('0 2px 10px rgba(var(--u-shadow-color-rgb), 0.14)')
    expect(content['--tip-shadow']).toContain(
      '0 8px 24px -4px rgba(var(--u-shadow-color-rgb), 0.12)'
    )
  })

  it('暗色主题下气泡柔影适配深色背景', () => {
    const content = declarations('html[data-theme=dark] .u-tip__content')!
    expect(content['--tip-shadow']).toContain('0 0 1px rgba(var(--u-text-color-title-rgb), 0.18)')
    expect(content['--tip-shadow']).toContain('0 4px 16px rgba(var(--u-shadow-color-rgb), 0.55)')
    expect(content['--tip-shadow']).toContain(
      '0 10px 28px -4px rgba(var(--u-shadow-color-rgb), 0.45)'
    )
  })

  it('箭头用毛玻璃顶层表面色，不带边框与阴影', () => {
    const arrow = declarations('.u-tip__arrow')!
    expect(arrow).toMatchObject({
      'background-color': 'var(--u-bg-surface-top)',
      'pointer-events': 'none',
      transform: 'rotate(45deg)'
    })
    expect(arrow['box-shadow']).toBeUndefined()
    expect(Object.keys(arrow).filter((key) => key.startsWith('border'))).toEqual([])
  })

  it.each(PLACEMENTS)('placement=%s 的箭头只保留外露一侧裁切', (side) => {
    const arrow = declarations(`[data-placement=${side}] > .u-tip__arrow`)!
    expect(arrow['clip-path']).toContain('polygon(')
    expect(Object.keys(arrow).filter((key) => key.startsWith('border'))).toEqual([])
  })

  it.each(['primary', 'success', 'warning', 'danger', 'info'])(
    '语义色 %s 覆盖气泡与箭头底色，不产生边框色',
    (type) => {
      const color = `var(--u-color-${type})`
      const content = declarations(`.u-tip--color-${type}`)!
      expect(content).toMatchObject({ 'background-color': color })
      expect(content['border-color']).toBeUndefined()

      const arrow = declarations(`.u-tip--color-${type} .u-tip__arrow`)!
      expect(arrow).toMatchObject({ 'background-color': color })
      expect(arrow['border-color']).toBeUndefined()
    }
  )
})
