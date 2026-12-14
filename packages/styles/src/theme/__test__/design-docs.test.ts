import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { describe, expect, it } from 'vite-plus/test'

import * as presets from '../presets'
import type { UITheme } from '../ui-theme'

const REPO_ROOT = resolve(import.meta.dirname, '../../../../..')
const DESIGN_DOC_PATH = join(REPO_ROOT, 'agent-docs', 'design.md')

const CANONICAL_SECTIONS = [
  'Overview',
  'Colors',
  'Typography',
  'Layout',
  'Elevation & Depth',
  'Shapes',
  'Components',
  "Do's and Don'ts"
] as const

function normalizeHex(color: string): string {
  const trimmed = color.trim()
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed
    return `#${r}${r}${g}${g}${b}${b}`
  }
  return trimmed
}

function extractH2Headings(markdownBody: string): string[] {
  const headings: string[] = []
  let inFence = false
  for (const line of markdownBody.split(/\r?\n/)) {
    if (line.startsWith('```') || line.startsWith('~~~')) {
      inFence = !inFence
      continue
    }
    if (!inFence && line.startsWith('## ')) {
      headings.push(line.slice(3).trim())
    }
  }
  return headings
}

describe('跨主题 DESIGN.md 防漂移校验', () => {
  const presetEntries = Object.entries(presets) as Array<[string, UITheme]>

  it('磁盘 agent-docs/design.md 与 scripts/generate-design-docs.ts 输出字节级一致', () => {
    const result = spawnSync('bun', ['run', 'design:check'], { cwd: REPO_ROOT, encoding: 'utf8' })

    expect(result.status, result.stderr || result.stdout).toBe(0)
  })

  it('按需字体索引、字族声明与本地切片一致', () => {
    const result = spawnSync('bun', ['run', 'fonts:gen', '--check'], {
      cwd: REPO_ROOT,
      encoding: 'utf8'
    })
    expect(result.status, result.stderr || result.stdout).toBe(0)
  })

  it('覆盖全部预置主题、满足 docs-server frontmatter 与 Google DESIGN.md 8 节标准顺序', () => {
    const content = readFileSync(DESIGN_DOC_PATH, 'utf8')
    expect(content.charCodeAt(0)).not.toBe(0xfeff)
    expect(content.startsWith('---\n')).toBe(true)

    const end = content.indexOf('\n---\n', 4)
    expect(end).toBeGreaterThan(0)
    const fm = content.slice(4, end)
    const body = content.slice(end + 5)

    expect(fm).toMatch(/^title:\s*".+"$/m)
    expect(fm).toMatch(/^description:\s*".+"$/m)
    expect(fm).toMatch(/^aliases:\s*\[.+\]$/m)
    expect(fm).toMatch(/^keywords:\s*\[.+\]$/m)

    expect(extractH2Headings(body)).toEqual([...CANONICAL_SECTIONS])

    for (const [exportName, uiTheme] of presetEntries) {
      expect(body).toContain(`\`${exportName}\``)
      expect(body).toContain(`\`${normalizeHex(uiTheme.theme.color.primary)}\``)
    }
  })
})
