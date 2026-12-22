import { EditPen, Folder, Internet, QuestionFilled, Terminal, Tools } from '@veltra/icons/normal'
import type { Component } from 'vue'

/**
 * 将工具名按 camelCase / PascalCase / snake_case / kebab-case / 路径分隔符拆为小写词元。
 * 避免无词边界子串匹配导致的误命中（如 create_task 误命中 ask、profile 误命中 file）。
 */
export function splitToolNameTokens(name: string): string[] {
  if (!name) return []
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

/**
 * 内置 toolName 词元 → icon：按精确词元匹配，顺序即优先级。
 * edit 置于 file 之前，使 edit_file 优先命中编辑图标。
 */
const TOOL_ICON_RULES: [tokens: ReadonlySet<string>, icon: Component][] = [
  [new Set(['edit', 'pencil', 'write', 'patch']), EditPen],
  [new Set(['bash', 'terminal', 'shell', 'exec', 'cmd', 'command']), Terminal],
  [new Set(['fs', 'file', 'files', 'read', 'folder', 'dir']), Folder],
  [new Set(['web', 'globe', 'http', 'fetch', 'search', 'url']), Internet],
  [new Set(['ask', 'question', 'questions']), QuestionFilled]
]

/** 未知名工具的兜底图标 */
export const FALLBACK_TOOL_ICON: Component = Tools

/**
 * 按工具名解析图标。
 * 优先级：精确名覆盖 overrides > 自定义 matcher > 内置词元规则 > 兜底图标。
 */
export function resolveToolIcon(
  name: string,
  overrides?: Record<string, Component>,
  matcher?: (name: string) => Component | undefined
): Component {
  const key = String(name ?? '')
  const fromOverride = overrides?.[key]
  if (fromOverride) return fromOverride

  const fromMatcher = matcher?.(key)
  if (fromMatcher) return fromMatcher

  const tokens = splitToolNameTokens(key)
  if (tokens.length) {
    for (const [ruleTokens, icon] of TOOL_ICON_RULES) {
      if (tokens.some((token) => ruleTokens.has(token))) return icon
    }
  }
  return FALLBACK_TOOL_ICON
}
