import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

import { describe, expect, it } from 'vite-plus/test'

import { warmPaperTheme } from '../theme/presets/warm-paper'

const REPO_ROOT = resolve(import.meta.dirname, '../../../..')

/** 主题经 `UITheme.render()` 真正写进 `html` 的 `--u-*` 变量名 */
const EMITTED_TOKENS = new Set(
  warmPaperTheme
    .themeToDeclarationList(warmPaperTheme.theme)
    .map((declaration) => declaration.slice(0, declaration.indexOf(':')))
)

const SCSS_ROOTS = [
  'packages/desktop/src',
  'packages/ai/src',
  'packages/sheet/src',
  'packages/directives/src',
  'packages/mobile/src'
]

function collectScss(dir: string, out: string[] = []): string[] {
  let entries: string[]
  try {
    entries = readdirSync(dir)
  } catch {
    return out
  }

  for (const entry of entries) {
    if (entry === 'node_modules' || entry === 'dist' || entry === '__test__') continue
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) {
      collectScss(path, out)
    } else if (path.endsWith('.scss')) {
      out.push(path)
    }
  }

  return out
}

/** `fn.use-var(a, b, $size)` 在 `m.size` 内按档展开成 `--u-a-b-<size>` */
const USE_VAR_RE = /fn\.use-var\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g

interface Unresolved {
  token: string
  file: string
}

function collectUnresolvedTokens(): Unresolved[] {
  const unresolved: Unresolved[] = []

  for (const file of SCSS_ROOTS.flatMap((root) => collectScss(join(REPO_ROOT, root)))) {
    const source = readFileSync(file, 'utf8')

    for (const match of source.matchAll(USE_VAR_RE)) {
      const args = match[1]!
        .split(',')
        .map((arg) => arg.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean)

      // 只有 `m.size` 里的 `$size` 能静态展开；其余 `$` 变量、插值与函数调用跳过
      const isSizeArg = (arg: string) => arg === '$size'
      if (
        args.some(
          (arg) =>
            arg.includes('(') || arg.includes('#') || (arg.startsWith('$') && !isSizeArg(arg))
        )
      ) {
        continue
      }

      const sizes = args.includes('$size') ? ['small', 'default', 'large'] : [null]
      for (const size of sizes) {
        const token = '--u-' + args.map((arg) => (arg === '$size' ? size : arg)).join('-')
        if (!EMITTED_TOKENS.has(token)) {
          unresolved.push({ token, file: relative(REPO_ROOT, file) })
        }
      }
    }
  }

  return unresolved
}

describe('fn.use-var 引用的 token', () => {
  it('都存在且带尺寸后缀，避免产出未定义的 --u-* 变量', () => {
    const grouped = new Map<string, string[]>()
    for (const { token, file } of collectUnresolvedTokens()) {
      grouped.set(token, [...(grouped.get(token) ?? []), file])
    }

    const report = [...grouped]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([token, files]) => `${token}（${[...new Set(files)].join(', ')}）`)
      .join('\n')

    expect(report).toBe('')
  })
})
