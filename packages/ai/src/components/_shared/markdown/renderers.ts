import { bem } from '@veltra/utils'
import {
  container,
  gfm,
  math,
  type MarkdownNode,
  type ParserExtension,
  type RenderContext,
  type Renderer,
  type TableCellNode,
  type TableNode,
  type TableRowNode
} from 'smooth-mark'
import { h, type VNodeChild } from 'vue'

import MdCallout from './components/md-callout.vue'
import MdCodeBlock from './components/md-code-block.vue'
import MdImage from './components/md-image.vue'
import MdListItem from './components/md-list-item.vue'
import MdList from './components/md-list.vue'
import MdMath from './components/md-math.vue'
import MdTable from './components/md-table.vue'

const cls = bem('ai-md')

const ALLOWED_CONTAINERS = new Set(['note', 'info', 'tip', 'warning', 'caution', 'danger', 'error'])

/** 默认启用的 smooth-mark 语法扩展集合（默认不启用 raw html）。 */
export const DEFAULT_EXTENSIONS: readonly ParserExtension[] = [
  gfm(),
  math(),
  container({ validateName: (name) => ALLOWED_CONTAINERS.has(name) })
]

const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:'])

/** 移除 ASCII 控制字符与空白后再识别协议，避免 `java\tscript:` / `\u0000javascript:` 绕过。 */
function stripControlAndWhitespace(input: string): string {
  let result = ''
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i)
    if (code > 0x20 && code !== 0x7f) {
      result += input[i]
    }
  }
  return result.toLowerCase()
}

/**
 * 校验并过滤 Markdown URL，拦截 `javascript:`、`vbscript:`、`data:text/html` 等危险协议。
 * - 放行相对路径（无 scheme）以及 `http:` / `https:` / `mailto:` / `tel:`。
 * - `allowDataImage` 为 `true` 时额外放行 `data:image/`（拒绝 `data:image/svg+xml`）。
 */
const SAFE_DATA_IMAGE_RE =
  /^data:image\/(?:png|jpe?g|gif|webp|avif|bmp|apng|x-icon|vnd\.microsoft\.icon)[;,]/

/** 放行相对路径、安全协议与白名单位图 data URI，拦截 javascript / vbscript / svg data URI 等危险链接 */
export function sanitizeUrl(raw: string, allowDataImage = false): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  const normalized = stripControlAndWhitespace(trimmed)
  const schemeMatch = /^([^:/?#]+):/.exec(normalized)
  if (!schemeMatch) return trimmed

  const scheme = `${schemeMatch[1]}:`
  if (SAFE_PROTOCOLS.has(scheme)) return trimmed

  if (allowDataImage && scheme === 'data:' && SAFE_DATA_IMAGE_RE.test(normalized)) {
    return trimmed
  }

  return null
}

/** 递归提取节点子树纯文本，避免 `renderText` 对 Vue VNode 执行 `String(vnode)`。 */
function collectPlainText(nodes: readonly MarkdownNode[]): string {
  let result = ''
  for (const node of nodes) {
    if (node.type === 'break') {
      result += ' '
    } else if ('value' in node && typeof node.value === 'string') {
      result += node.value
    } else if ('children' in node && Array.isArray(node.children)) {
      result += collectPlainText(node.children)
    }
  }
  return result
}

/** 把行内 AST 还原为 Markdown 文本，供表格复制生成标准 GFM 语法。 */
function serializeInlineMarkdown(nodes: readonly MarkdownNode[]): string {
  let out = ''
  for (const node of nodes) {
    switch (node.type) {
      case 'text':
        out += node.value
        break
      case 'emphasis':
        out += `*${serializeInlineMarkdown(node.children)}*`
        break
      case 'strong':
        out += `**${serializeInlineMarkdown(node.children)}**`
        break
      case 'strikethrough':
        out += `~~${serializeInlineMarkdown(node.children)}~~`
        break
      case 'codeSpan':
        out += `\`${node.value}\``
        break
      case 'break':
        out += '<br>'
        break
      case 'link': {
        const label = serializeInlineMarkdown(node.children)
        const title = node.title ? ` "${node.title.replace(/"/g, '\\"')}"` : ''
        out += `[${label}](${node.destination}${title})`
        break
      }
      case 'autolink':
        out += `<${node.value}>`
        break
      case 'image': {
        const alt = serializeInlineMarkdown(node.children)
        const title = node.title ? ` "${node.title.replace(/"/g, '\\"')}"` : ''
        out += `![${alt}](${node.destination}${title})`
        break
      }
      case 'mathInline':
        out += `$${node.value}$`
        break
      case 'htmlInline':
        out += node.value
        break
      default:
        if ('value' in node && typeof node.value === 'string') out += node.value
        else if ('children' in node && Array.isArray(node.children)) {
          out += serializeInlineMarkdown(node.children)
        }
    }
  }
  return out
}

function formatAlignDelimiter(align: TableNode['align'][number]): string {
  if (align === 'left') return ':---'
  if (align === 'center') return ':---:'
  if (align === 'right') return '---:'
  return '---'
}

/** 按 GFM 语法序列化表格节点，保留对齐分隔行与单元格内 Markdown 格式。 */
export function serializeTableMarkdown(node: TableNode): string {
  const headerRow = node.children.find((row) => row.header)
  const bodyRows = node.children.filter((row) => !row.header)
  const colCount = Math.max(
    node.align.length,
    ...node.children.map((row) => row.children.length),
    0
  )
  if (colCount === 0) return ''

  const formatRow = (row: TableRowNode) => {
    const cells: string[] = []
    for (let i = 0; i < colCount; i++) {
      const cell = row.children[i]
      const raw = cell ? serializeInlineMarkdown(cell.children) : ''
      cells.push(raw.trim().replace(/\r?\n/g, '<br>').replace(/\|/g, '\\|'))
    }
    return `| ${cells.join(' | ')} |`
  }

  const lines: string[] = []
  if (headerRow) lines.push(formatRow(headerRow))
  lines.push(
    `| ${Array.from({ length: colCount }, (_, i) => formatAlignDelimiter(node.align[i] ?? null)).join(' | ')} |`
  )
  for (const row of bodyRows) lines.push(formatRow(row))
  return lines.join('\n')
}

function renderTableCell(
  node: TableCellNode,
  isHeader: boolean,
  context: RenderContext<VNodeChild>
): VNodeChild {
  return h(
    isHeader ? 'th' : 'td',
    { style: node.align ? { textAlign: node.align } : undefined },
    context.render(node.children)
  )
}

export interface DefaultRendererOptions {
  openLinksInNewTab: boolean
  onPreviewImage: (src: string, alt?: string) => void
  customRenderer?: Partial<Renderer<VNodeChild>>
}

/** 构建覆盖 smooth-mark 全部 24 种节点的默认 Vue VNode 渲染表，并与 `customRenderer` 合并。 */
export function createDefaultRenderer(options: DefaultRendererOptions): Renderer<VNodeChild> {
  const { openLinksInNewTab, onPreviewImage, customRenderer } = options
  const linkAttrs = openLinksInNewTab ? { target: '_blank', rel: 'noopener noreferrer' } : undefined

  const defaults: Renderer<VNodeChild> = {
    text: (node) => node.value,
    emphasis: (node, context) => h('em', context.render(node.children)),
    strong: (node, context) => h('strong', context.render(node.children)),
    strikethrough: (node, context) => h('del', context.render(node.children)),
    codeSpan: (node) => h('code', { class: cls.e('inline-code') }, node.value),
    break: () => h('br'),
    link: (node, context) => {
      const safeHref = sanitizeUrl(node.destination)
      if (!safeHref) return h('span', context.render(node.children))
      return h(
        'a',
        { class: cls.e('link'), href: safeHref, title: node.title ?? undefined, ...linkAttrs },
        context.render(node.children)
      )
    },
    autolink: (node) => {
      const safeHref = sanitizeUrl(node.destination)
      if (!safeHref) return h('span', node.value)
      return h('a', { class: cls.e('link'), href: safeHref, ...linkAttrs }, node.value)
    },
    image: (node) => {
      const alt = collectPlainText(node.children)
      const safeSrc = sanitizeUrl(node.destination, true)
      if (!safeSrc) return h('span', alt)
      return h(MdImage, {
        src: safeSrc,
        alt: alt || undefined,
        title: node.title ?? undefined,
        onPreview: onPreviewImage
      })
    },
    paragraph: (node, context) =>
      h('p', { class: cls.e('paragraph') }, context.render(node.children)),
    heading: (node, context) =>
      h(
        `h${node.level}`,
        { class: [cls.e('heading'), cls.e(`h${node.level}`)] },
        context.render(node.children)
      ),
    codeBlock: (node) => {
      const lang = node.info.trim().split(/\s+/)[0] ?? ''
      return h(MdCodeBlock, { code: node.value, lang })
    },
    thematicBreak: () => h('hr', { class: cls.e('hr') }),
    // 默认安全转义文本展示，绝不使用 innerHTML
    htmlBlock: (node) => h('pre', { class: cls.e('html-block') }, h('code', node.value)),
    htmlInline: (node) => h('code', { class: cls.e('html-inline') }, node.value),
    mathBlock: (node) => h(MdMath, { value: node.value, display: true }),
    mathInline: (node) => h(MdMath, { value: node.value, display: false }),
    table: (node, context) => {
      const headerRows: TableRowNode[] = []
      const bodyRows: TableRowNode[] = []
      for (const row of node.children) {
        if (row.header) headerRows.push(row)
        else bodyRows.push(row)
      }
      const sections: VNodeChild[] = []
      if (headerRows.length) sections.push(h('thead', context.render(headerRows)))
      if (bodyRows.length) sections.push(h('tbody', context.render(bodyRows)))
      return h(
        MdTable,
        { toMarkdown: () => serializeTableMarkdown(node) },
        { default: () => h('table', { class: cls.e('table') }, sections) }
      )
    },
    tableRow: (node, context) => {
      // 宿主显式声明 tableCell（含置为 undefined 走 fallback）时走标准分发；
      // 否则直接按 row.header 区分 th / td。TableCellNode 无 header 字段，
      // 宿主覆写 tableCell 且需区分 th/td 时应同时覆写 tableRow。
      if (customRenderer && Object.hasOwn(customRenderer, 'tableCell')) {
        return h('tr', context.render(node.children))
      }
      return h(
        'tr',
        node.children.map((cell) => renderTableCell(cell, node.header, context))
      )
    },
    tableCell: (node, context) => renderTableCell(node, false, context),
    blockquote: (node, context) =>
      h('blockquote', { class: cls.e('blockquote') }, context.render(node.children)),
    container: (node, context) =>
      h(
        MdCallout,
        { name: node.name, title: node.title },
        { default: () => context.render(node.children) }
      ),
    list: (node, context) =>
      h(
        MdList,
        {
          ordered: node.ordered,
          start: node.ordered && node.start !== 1 ? node.start : undefined,
          tight: node.tight
        },
        { default: () => context.render(node.children) }
      ),
    listItem: (node, context) =>
      h(MdListItem, { checked: node.checked }, { default: () => context.render(node.children) })
  }

  return customRenderer ? { ...defaults, ...customRenderer } : defaults
}
