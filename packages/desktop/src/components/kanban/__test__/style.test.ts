import { compileString, NodePackageImporter } from 'sass-embedded'
import { describe, expect, it } from 'vite-plus/test'

const css = compileString("@use '../style';", {
  syntax: 'scss',
  url: new URL('./__test__.scss', import.meta.url),
  importers: [new NodePackageImporter('.')]
}).css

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

describe('UKanban 样式', () => {
  it('列容器使用不透明实底，半透明主题下不穿透', () => {
    expect(declarations('.u-kanban__column')).toMatchObject({
      'background-color': 'rgb(var(--u-bg-color-bottom-rgb))'
    })
  })

  it('卡片走毛玻璃表面：半透明底叠加模糊，关闭/降级时回落不透明实底', () => {
    expect(declarations('.u-kanban__card')).toMatchObject({
      'background-color': 'var(--u-glass-nested-bg, var(--u-bg-surface-top))',
      'backdrop-filter': 'var(--u-glass-nested-filter, var(--u-bg-filter))',
      '-webkit-backdrop-filter': 'var(--u-glass-nested-filter, var(--u-bg-filter))'
    })
    expect(declarations('.u-kanban__card > *')).toMatchObject({
      '--u-glass-nested-filter': 'none',
      '--u-glass-nested-bg': 'var(--u-bg-color-top)'
    })
  })
})
