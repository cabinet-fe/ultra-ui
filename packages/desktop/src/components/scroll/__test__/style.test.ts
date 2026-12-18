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

describe('UScroll 样式', () => {
  it('滚动容器隔离内部层叠上下文，滚动条层级位于内容之上', () => {
    expect(declarations('.u-scroll__container')).toMatchObject({ isolation: 'isolate' })
    expect(declarations('.u-scroll__bar-x')).toMatchObject({ 'z-index': '1' })
    expect(declarations('.u-scroll__bar-y')).toMatchObject({ 'z-index': '1' })
  })
})
