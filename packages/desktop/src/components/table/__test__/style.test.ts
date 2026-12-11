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

describe('UTable 样式', () => {
  it('容器与单元格始终走不透明实底，不使用毛玻璃与渐变合成', () => {
    expect(declarations('.u-table')).toMatchObject({
      'background-color': 'rgb(var(--u-bg-color-top-rgb))'
    })
    expect(declarations('.u-table__cell')).toMatchObject({
      'background-color': 'rgb(var(--u-bg-color-top-rgb))'
    })
    expect(declarations('.u-table__cell')?.transition).toBeUndefined()
    expect(css).not.toContain('backdrop-filter')
    expect(css).not.toContain('linear-gradient')
  })

  it('行态与表头直接走不透明语义背景变量，固定列与普通列一致', () => {
    expect(declarations('.u-table__head .u-table__cell')).toMatchObject({
      'background-color': 'var(--u-table-header-bg, var(--u-bg-color-hover))'
    })
    expect(declarations('.u-table__row.is-stripe > .u-table__cell')).toMatchObject({
      'background-color': 'var(--u-table-stripe-bg, var(--u-bg-color-row-stripe))'
    })
    expect(declarations('.u-table__row:hover > .u-table__cell')).toMatchObject({
      'background-color': 'var(--u-table-hover-bg, var(--u-bg-color-row-hover))'
    })
  })
})
