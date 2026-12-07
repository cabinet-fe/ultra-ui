import { compileString, NodePackageImporter } from 'sass-embedded'
import { describe, expect, it } from 'vite-plus/test'

const css = compileString("@use '../style';", {
  syntax: 'scss',
  url: new URL('./__test__.scss', import.meta.url),
  // 入口目录只用于非磁盘源码里的 pkg: 引用；这里的 pkg: 都写在磁盘上的 style.scss 里，按该文件所在目录解析
  importers: [new NodePackageImporter('.')]
}).css

/** 取指定选择器那条规则的声明表；没有这条规则时为 undefined */
function declarations(selector: string): Record<string, string> | undefined {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const body = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .match(new RegExp(`(?:^|[{}])\\s*${escaped}\\s*\\{([^}]*)\\}`))?.[1]
  if (!body) return undefined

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

describe('UForm 样式', () => {
  it('只读态在表单级只拉开行距，label 与值的只读视觉由各表单项的 .is-readonly 承担', () => {
    // 局部可编辑字段（显式 readonly=false）不带 .is-readonly，表单级若再下发只读视觉就会套到它身上
    expect(declarations('.u-form.is-readonly')).toEqual({ gap: '10px 12px' })
  })
})
