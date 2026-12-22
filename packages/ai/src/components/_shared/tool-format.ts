import { isObj } from '@cat-kit/core'

import { parseToolArgs } from '../../chat/message-helpers'

/**
 * 工具调用参数摘要、格式化与文本裁剪（纯函数，任何输入都不得 throw）。
 */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  isObj(value) && !Array.isArray(value)

const isScalar = (value: unknown): value is string | number | boolean | null | undefined =>
  value == null ||
  typeof value === 'string' ||
  typeof value === 'number' ||
  typeof value === 'boolean'

function scalarText(value: string | number | boolean | null | undefined): string {
  if (value == null) return ''
  if (typeof value === 'boolean') return value ? '是' : '否'
  if (typeof value === 'number') return String(value)
  return value
}

/**
 * 单行化 + 截断，用于折叠头摘要与导航预览。
 * 单遍字符扫描至 limit，不对长文本做整串正则替换。
 */
export function clipText(text: string, limit: number): string {
  if (!text || limit <= 0) return ''
  let out = ''
  let inSpace = true
  let truncated = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!
    if (ch <= ' ' || /\s/.test(ch)) {
      if (!inSpace) {
        if (out.length >= limit) {
          truncated = true
          break
        }
        out += ' '
        inSpace = true
      }
      continue
    }
    if (out.length >= limit) {
      truncated = true
      break
    }
    out += ch
    inSpace = false
  }

  const trimmed = out.endsWith(' ') ? out.slice(0, -1) : out
  return truncated ? `${trimmed}…` : trimmed
}

/**
 * 取最后一行非空文本（步骤行 / 思考块折叠态的滚动展示）。
 * 从尾部经 lastIndexOf 反向扫描，不为长文本建行数组。
 */
export function lastNonEmptyLine(text: string): string {
  let end = text.length
  while (end > 0) {
    const start = text.lastIndexOf('\n', end - 1) + 1
    const line = text.slice(start, end).trim()
    if (line) return line
    if (start === 0) return ''
    end = start - 1
  }
  return ''
}

/** 折叠头摘要的截断上限：超过它的内容无法在头部完整展示 */
const SUMMARY_LIMIT = 60

/** 摘要优先取这些键：它们最能让用户一眼看懂「这次调用了什么」 */
const SUMMARY_KEYS = [
  'command',
  'cmd',
  'path',
  'file_path',
  'filepath',
  'file',
  'filename',
  'query',
  'q',
  'url',
  'expression',
  'city',
  'target',
  'page',
  'name',
  'title',
  'id'
]

/** 工具参数的一句话摘要（折叠头右侧展示），取不到返回空串 */
export function summarizeArguments(value: unknown): string {
  let args = value
  if (typeof value === 'string') {
    const parsed = parseToolArgs<unknown>(value)
    if (parsed === undefined) return clipText(value, SUMMARY_LIMIT)
    args = parsed
  }
  if (args == null) return ''
  if (!isRecord(args)) return isScalar(args) ? clipText(scalarText(args), SUMMARY_LIMIT) : ''

  for (const key of SUMMARY_KEYS) {
    const item = args[key]
    if (isScalar(item) && item != null) {
      const text = scalarText(item).trim()
      if (text) return clipText(text, SUMMARY_LIMIT)
    }
  }

  const values = Object.values(args)
  const firstText = values.find((item) => typeof item === 'string' && item.trim())
  if (typeof firstText === 'string') return clipText(firstText, SUMMARY_LIMIT)

  const scalars = values.filter(
    (item): item is string | number | boolean => isScalar(item) && item != null
  )
  return scalars.length === 1 ? clipText(scalarText(scalars[0]), SUMMARY_LIMIT) : ''
}

function isEmptyEntry(value: unknown): boolean {
  if (value == null) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  if (isRecord(value)) return Object.values(value).every(isEmptyEntry)
  return false
}

/**
 * 参数是否已被折叠头摘要完整覆盖（或本身为空）：
 * 单标量（或未截断的单行短文本）参数已在头部逐字可见，展开后的 body 不再重复展示参数块。
 * 多字段、多行文本、被截断的长值、嵌套结构返回 false。
 */
export function isSummarizedInHeader(value: unknown): boolean {
  if (value == null) return true
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return true
    const parsed = parseToolArgs<unknown>(trimmed)
    if (parsed !== undefined) return isSummarizedInHeader(parsed)
    return !trimmed.includes('\n') && trimmed.length <= SUMMARY_LIMIT
  }
  if (typeof value === 'number' || typeof value === 'boolean') return true
  if (Array.isArray(value)) return value.length === 0
  if (isRecord(value)) {
    const nonEmpty = Object.values(value).filter((v) => !isEmptyEntry(v))
    if (nonEmpty.length === 0) return true
    if (nonEmpty.length > 1) return false
    const single = nonEmpty[0]!
    if (typeof single === 'number' || typeof single === 'boolean') return true
    if (typeof single === 'string') {
      const trimmed = single.trim()
      return (
        parseToolArgs<unknown>(trimmed) === undefined &&
        !trimmed.includes('\n') &&
        trimmed.length <= SUMMARY_LIMIT
      )
    }
    return false
  }
  return true
}

/** 将工具参数或结果格式化为易读缩进文本（非 JSON 原样返回） */
export function formatToolData(raw: unknown): string {
  if (raw == null) return ''
  if (typeof raw === 'string') {
    const parsed = parseToolArgs<unknown>(raw)
    if (parsed !== undefined) return JSON.stringify(parsed, null, 2)
    return raw
  }
  if (
    typeof raw === 'number' ||
    typeof raw === 'boolean' ||
    typeof raw === 'bigint' ||
    typeof raw === 'symbol'
  ) {
    return String(raw)
  }
  try {
    return JSON.stringify(raw, null, 2) ?? ''
  } catch {
    return Object.prototype.toString.call(raw)
  }
}
