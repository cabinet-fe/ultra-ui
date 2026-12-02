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
})
