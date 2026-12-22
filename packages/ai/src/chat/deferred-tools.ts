import type { ChatTool, ChatToolCall } from './types'

export const SEARCH_TOOLS_NAME = 'search_tools'
export const CALL_TOOL_NAME = 'call_tool'

export interface DeferredToolSummary {
  name: string
  description: string
}

export interface DeferredToolDetail extends DeferredToolSummary {
  parameters: Record<string, unknown>
}

export type CallToolResolution =
  | { ok: true; tool: ChatTool; args: unknown }
  | { ok: false; error: string }

// 参考 Pi codemode ranking.ts：Okapi BM25 参数与字段权重
const BM25_K1 = 1.2
const BM25_B = 0.75
const NAME_WEIGHT = 3
const LABEL_WEIGHT = 2

const wordSegmenter =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'word' })
    : undefined

const STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'by',
  'for',
  'from',
  'in',
  'is',
  'it',
  'of',
  'on',
  'or',
  'that',
  'the',
  'this',
  'to',
  'with'
])

/** 简易英文单复数词干还原 */
function stem(term: string): string {
  if (term.length > 4 && term.endsWith('ies')) return `${term.slice(0, -3)}y`
  if (term.length > 4 && /(ches|shes|sses|xes|zes)$/.test(term)) return term.slice(0, -2)
  if (term.length > 3 && term.endsWith('s') && !term.endsWith('ss')) return term.slice(0, -1)
  return term
}

/**
 * 中英文混合分词：拆 camelCase 后，纯 ASCII 走空格切分，
 * 含中文等无空格文本走原生 Intl.Segmenter 按词切分。
 */
function tokenize(text: string): string[] {
  const normalized = text
    .normalize('NFC')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')

  const words = /^[a-z0-9 ]*$/.test(normalized)
    ? normalized.split(' ')
    : wordSegmenter
      ? Array.from(wordSegmenter.segment(normalized), (s) => (s.isWordLike ? s.segment : ''))
      : normalized.split(' ')

  return words
    .filter((word) => word.length > 0 && !STOP_WORDS.has(word))
    .map((word) => (/^[a-z0-9]+$/.test(word) ? stem(word) : word))
}

function normalizeName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_$]/g, '_')
}

/** 递归收集工具参数 schema 中的属性名与描述文本 */
function collectSchemaText(schema: unknown, parts: string[]): void {
  if (typeof schema !== 'object' || schema === null || Array.isArray(schema)) return
  const node = schema as Record<string, unknown>
  if (typeof node.description === 'string') parts.push(node.description)
  if (
    typeof node.properties === 'object' &&
    node.properties !== null &&
    !Array.isArray(node.properties)
  ) {
    for (const [key, prop] of Object.entries(node.properties as Record<string, unknown>)) {
      parts.push(key)
      collectSchemaText(prop, parts)
    }
  }
  collectSchemaText(node.items, parts)
  for (const key of ['anyOf', 'oneOf', 'allOf']) {
    const variants = node[key]
    if (Array.isArray(variants)) {
      for (const variant of variants) collectSchemaText(variant, parts)
    }
  }
}

interface IndexedDeferredTool {
  tool: ChatTool
  nameTerms: ReadonlySet<string>
  labelTerms: ReadonlySet<string>
  textCounts: ReadonlyMap<string, number>
  textLength: number
}

function indexDeferredTool(tool: ChatTool): IndexedDeferredTool {
  const parts = [tool.description]
  collectSchemaText(tool.parameters, parts)
  const textCounts = new Map<string, number>()
  let textLength = 0
  for (const term of tokenize(parts.join(' '))) {
    textCounts.set(term, (textCounts.get(term) ?? 0) + 1)
    textLength++
  }
  return {
    tool,
    nameTerms: new Set(tokenize(tool.name)),
    labelTerms: new Set(tokenize(tool.label ?? '')),
    textCounts,
    textLength
  }
}

function summarizeTools(deferredTools: readonly ChatTool[]): DeferredToolSummary[] {
  return deferredTools.map((tool) => ({ name: tool.name, description: tool.description }))
}

/** 按 BM25 + 中英文分词检索延迟工具：空查询或未命中均返回名称+简介清单（兜底防重复盲搜） */
export function searchDeferredTools(
  deferredTools: readonly ChatTool[],
  query?: string
): DeferredToolSummary[] | DeferredToolDetail[] {
  const trimmed = query?.trim() ?? ''
  if (!trimmed) return summarizeTools(deferredTools)
  if (deferredTools.length === 0) return []

  const queryTerms = new Set(tokenize(trimmed))
  if (queryTerms.size === 0) return summarizeTools(deferredTools)

  const indexed = deferredTools.map(indexDeferredTool)
  const averageLength = indexed.reduce((sum, doc) => sum + doc.textLength, 0) / indexed.length || 1
  const idf = new Map(
    [...queryTerms].map((term) => {
      const freq = indexed.filter(
        (doc) => doc.nameTerms.has(term) || doc.labelTerms.has(term) || doc.textCounts.has(term)
      ).length
      return [term, Math.log(1 + (indexed.length - freq + 0.5) / (freq + 0.5))] as const
    })
  )

  const exactQuery = normalizeName(trimmed)
  const matches: { tool: ChatTool; score: number; covered: number; exact: boolean }[] = []

  for (const doc of indexed) {
    const norm = BM25_K1 * (1 - BM25_B + (BM25_B * doc.textLength) / averageLength)
    let score = 0
    let covered = 0
    for (const term of queryTerms) {
      const count = doc.textCounts.get(term) ?? 0
      const weight =
        (doc.nameTerms.has(term) ? NAME_WEIGHT : 0) +
        (doc.labelTerms.has(term) ? LABEL_WEIGHT : 0) +
        (count * (BM25_K1 + 1)) / (count + norm)
      if (weight > 0) covered++
      score += (idf.get(term) ?? 0) * weight
    }
    if (score === 0) continue
    matches.push({
      tool: doc.tool,
      score,
      covered,
      exact: normalizeName(doc.tool.name) === exactQuery
    })
  }

  // 未命中时兜底返回全部工具摘要，避免模型换词反复重试
  if (matches.length === 0) return summarizeTools(deferredTools)

  matches.sort(
    (a, b) => Number(b.exact) - Number(a.exact) || b.covered - a.covered || b.score - a.score
  )
  return matches.map(({ tool }) => ({
    name: tool.name,
    description: tool.description,
    parameters: tool.parameters
  }))
}

/** 构造固定元工具 `search_tools` 与 `call_tool`（schema 恒定，保持前缀缓存稳定） */
export function createDeferredMetaTools(deferredTools: readonly ChatTool[]): ChatTool[] {
  const searchTool: ChatTool<{ query?: string }> = {
    name: SEARCH_TOOLS_NAME,
    label: '查询工具',
    description:
      '按关键词检索延迟加载的可用工具（不传 query 返回工具名称与简介清单，传 query 返回匹配工具的完整参数 Schema；若未命中会直接返回全部工具清单）；查到后用 call_tool 调用。',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: '搜索关键词（可匹配工具名、中文标签、描述或参数）；留空返回全部延迟工具清单'
        }
      }
    },
    parallel: true,
    execute: ({ query }) => {
      const tools = searchDeferredTools(deferredTools, query)
      const isFallback = Boolean(query?.trim()) && tools.every((t) => !('parameters' in t))
      return isFallback
        ? {
            fallback: true,
            note: '未精确匹配，已返回全部可用延迟工具清单，请按名称重新查询 Schema',
            tools
          }
        : { tools }
    }
  }

  const callTool: ChatTool<{ name: string; arguments?: Record<string, unknown> }> = {
    name: CALL_TOOL_NAME,
    label: '调用工具',
    description: '执行通过 search_tools 查到的延迟工具。',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: '目标延迟工具名称（来自 search_tools 返回）' },
        arguments: { type: 'object', description: '传给目标工具的参数对象' }
      },
      required: ['name']
    },
    // 实际执行由 useChat 在 executeToolCall 中解包路由，以复用审批、中断与终结工具逻辑
    execute: () => {
      throw new Error('call_tool must be dispatched by useChat')
    }
  }

  return [searchTool, callTool]
}

/** 从 `call_tool` 的参数中解析目标延迟工具及其入参 */
export function resolveCallToolTarget(
  toolCall: ChatToolCall,
  deferredTools: readonly ChatTool[]
): CallToolResolution {
  let payload: unknown
  try {
    payload = toolCall.arguments ? JSON.parse(toolCall.arguments) : {}
  } catch (err) {
    return {
      ok: false,
      error: `call_tool 参数不是合法 JSON：${err instanceof Error ? err.message : String(err)}`
    }
  }

  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return { ok: false, error: 'call_tool 参数必须是包含 name 的对象' }
  }

  const { name, arguments: rawArgs } = payload as { name?: unknown; arguments?: unknown }
  if (typeof name !== 'string' || !name) {
    return { ok: false, error: 'call_tool 缺少有效的工具名 name' }
  }

  const target = deferredTools.find((t) => t.name === name)
  if (!target) {
    return { ok: false, error: `未知的延迟工具：${name}` }
  }

  return { ok: true, tool: target, args: rawArgs ?? {} }
}
