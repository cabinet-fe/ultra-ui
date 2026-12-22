import { Check, CircleClose, InfoFilled, Tips, WarningFilled } from '@veltra/icons/normal'
import { bem } from '@veltra/utils'
import {
  container,
  gfm,
  math,
  type ImageNode,
  type MarkdownNode,
  type MarkdownRenderer,
  type ParserExtension,
  type RenderContext,
  type Renderer,
  type TableCellNode,
  type TableNode,
  type TableRowNode
} from 'smooth-mark'
import { h, type Component, type VNodeChild } from 'vue'

import type {
  AiMarkdownCalloutConfig,
  AiMarkdownNodeRenderer,
  AiMarkdownNodeType,
  AiMarkdownOptions,
  AiMarkdownRendererMap,
  AiMarkdownTrustedHtml
} from '../../../types/ai-markdown'
import MdCodeBlock from './components/md-code-block.vue'
import MdImage from './components/md-image.vue'
import MdMath from './components/md-math.vue'
import MdTable from './components/md-table.vue'
import { NodeMemo } from './node-memo'

const cls = bem('ai-md')

const BUILTIN_CALLOUTS: Record<
  string,
  { title: string; tone: 'info' | 'success' | 'warning' | 'danger'; icon: Component }
> = {
  note: { title: '说明', tone: 'info', icon: InfoFilled },
  info: { title: '信息', tone: 'info', icon: InfoFilled },
  tip: { title: '提示', tone: 'success', icon: Tips },
  warning: { title: '注意', tone: 'warning', icon: WarningFilled },
  caution: { title: '谨慎', tone: 'warning', icon: WarningFilled },
  danger: { title: '危险', tone: 'danger', icon: CircleClose },
  error: { title: '错误', tone: 'danger', icon: CircleClose }
}

const ALLOWED_CONTAINERS = new Set(Object.keys(BUILTIN_CALLOUTS))

/** 默认启用的 smooth-mark 语法扩展集合（默认不启用 raw html）。 */
export const DEFAULT_EXTENSIONS: readonly ParserExtension[] = [
  gfm(),
  math(),
  container({ validateName: (name) => ALLOWED_CONTAINERS.has(name) })
]

/** 根据 options 组合生效扩展：支持 extensions 全量覆盖、extraExtensions 增量追加与自定义 callouts 名称注册 */
export function resolveMarkdownExtensions(
  options?: Pick<AiMarkdownOptions, 'extensions' | 'extraExtensions' | 'callouts'>
): readonly ParserExtension[] {
  if (options?.extensions) return options.extensions

  const customCallouts = options?.callouts
  const hasExtraCalloutNames =
    !!customCallouts && Object.keys(customCallouts).some((name) => !ALLOWED_CONTAINERS.has(name))

  const base = hasExtraCalloutNames
    ? [
        gfm(),
        math(),
        container({
          validateName: (name) =>
            ALLOWED_CONTAINERS.has(name) ||
            (!!customCallouts && Object.hasOwn(customCallouts, name))
        })
      ]
    : DEFAULT_EXTENSIONS

  if (options?.extraExtensions?.length) {
    return [...base, ...options.extraExtensions]
  }
  return base
}

/** 判定自定义钩子返回是否为显式声明安全的 `{ html: string }` 对象 */
export function isTrustedHtml(value: unknown): value is AiMarkdownTrustedHtml {
  return (
    typeof value === 'object' &&
    value !== null &&
    'html' in value &&
    typeof (value as AiMarkdownTrustedHtml).html === 'string'
  )
}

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

/** 按 CommonMark 规范为含反引号的行内代码动态加长定界符 */
function formatCodeSpan(value: string): string {
  let maxRun = 0
  let run = 0
  for (let i = 0; i < value.length; i++) {
    if (value.charCodeAt(i) === 96) {
      run++
      if (run > maxRun) maxRun = run
    } else {
      run = 0
    }
  }
  const fence = '`'.repeat(maxRun + 1)
  const pad = value.startsWith('`') || value.endsWith('`') ? ' ' : ''
  return `${fence}${pad}${value}${pad}${fence}`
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
        out += formatCodeSpan(node.value)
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

/** 按 GFM 语法序列化表格节点，保留对齐分隔行与单元格内 Markdown 格式；无表头时不输出孤立分隔行。 */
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
  if (headerRow) {
    lines.push(formatRow(headerRow))
    lines.push(
      `| ${Array.from({ length: colCount }, (_, i) => formatAlignDelimiter(node.align[i] ?? null)).join(' | ')} |`
    )
  }
  for (const row of bodyRows) lines.push(formatRow(row))
  return lines.join('\n')
}

function parseCodeInfo(info: string): { lang: string; meta: string; title: string } {
  const trimmed = info.trim()
  if (!trimmed) return { lang: '', meta: '', title: '' }
  const spaceIdx = trimmed.search(/\s/)
  if (spaceIdx === -1) return { lang: trimmed, meta: '', title: '' }
  const lang = trimmed.slice(0, spaceIdx)
  const meta = trimmed.slice(spaceIdx + 1).trim()
  const titleMatch = /(?:^|\s)title=(?:"([^"]+)"|'([^']+)'|(\S+))/.exec(meta)
  const title = titleMatch ? (titleMatch[1] ?? titleMatch[2] ?? titleMatch[3] ?? '') : ''
  return { lang, meta, title }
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
  /** 获取所属 MarkdownRenderer 实例，用于 list/table/blockquote/container 子节点 NodeMemo 隔离 */
  getRenderer?: () => MarkdownRenderer<VNodeChild> | undefined
  customRenderer?: AiMarkdownRendererMap
  highlightCode?: AiMarkdownOptions['highlightCode']
  renderMath?: AiMarkdownOptions['renderMath']
  transformUrl?: AiMarkdownOptions['transformUrl']
  callouts?: Record<string, AiMarkdownCalloutConfig>
  copyToast?: boolean
}

/** 构建覆盖 smooth-mark 全部 24 种节点的默认 Vue VNode 渲染表，并与 `customRenderer` 组合（支持第 3 参数 defaultRender）。 */
export function createDefaultRenderer(options: DefaultRendererOptions): Renderer<VNodeChild> {
  const {
    openLinksInNewTab,
    onPreviewImage,
    getRenderer,
    customRenderer,
    highlightCode,
    renderMath,
    transformUrl,
    callouts,
    copyToast = false
  } = options
  const linkAttrs = openLinksInNewTab ? { target: '_blank', rel: 'noopener noreferrer' } : undefined

  const resolveSafeUrl = (raw: string, kind: 'link' | 'image'): string | null => {
    const safe = sanitizeUrl(raw, kind === 'image')
    if (!safe) return null
    if (!transformUrl) return safe
    const transformed = transformUrl(safe, kind)
    if (!transformed) return null
    return sanitizeUrl(transformed, kind === 'image')
  }

  const renderMemoChildren = (
    nodes: readonly MarkdownNode[],
    context: RenderContext<VNodeChild>
  ): VNodeChild[] => {
    const mdRenderer = getRenderer?.()
    if (!mdRenderer) return context.render(nodes)
    return nodes.map((child) =>
      h(NodeMemo, { key: child.id, node: child, version: child.version, renderer: mdRenderer })
    )
  }

  const renderImageNode = (node: ImageNode, block: boolean): VNodeChild => {
    const alt = collectPlainText(node.children)
    const safeSrc = resolveSafeUrl(node.destination, 'image')
    if (!safeSrc) return h('span', alt)
    return h(MdImage, {
      src: safeSrc,
      alt: alt || undefined,
      title: node.title ?? undefined,
      block,
      onPreview: onPreviewImage
    })
  }

  const defaults: Renderer<VNodeChild> = {
    text: (node) => node.value,
    emphasis: (node, context) => h('em', context.render(node.children)),
    strong: (node, context) => h('strong', context.render(node.children)),
    strikethrough: (node, context) => h('del', context.render(node.children)),
    codeSpan: (node) => h('code', { class: cls.e('inline-code') }, node.value),
    break: () => h('br'),
    link: (node, context) => {
      const safeHref = resolveSafeUrl(node.destination, 'link')
      if (!safeHref) return h('span', context.render(node.children))
      return h(
        'a',
        { class: cls.e('link'), href: safeHref, title: node.title ?? undefined, ...linkAttrs },
        context.render(node.children)
      )
    },
    autolink: (node) => {
      const safeHref = resolveSafeUrl(node.destination, 'link')
      if (!safeHref) return h('span', node.value)
      return h('a', { class: cls.e('link'), href: safeHref, ...linkAttrs }, node.value)
    },
    image: (node) => renderImageNode(node, false),
    paragraph: (node, context) => {
      // 段落仅含单张图片时以块级卡片形态展示；若宿主自定义了 image 渲染器仍走标准分发
      if (
        node.children.length === 1 &&
        node.children[0]!.type === 'image' &&
        (!customRenderer || !Object.hasOwn(customRenderer, 'image'))
      ) {
        return h('p', { class: [cls.e('paragraph'), bem.is('media')] }, [
          renderImageNode(node.children[0]!, true)
        ])
      }
      return h('p', { class: cls.e('paragraph') }, context.render(node.children))
    },
    heading: (node, context) =>
      h(
        `h${node.level}`,
        { class: [cls.e('heading'), cls.e(`h${node.level}`)] },
        context.render(node.children)
      ),
    codeBlock: (node) => {
      const { lang, meta, title } = parseCodeInfo(node.info)
      return h(MdCodeBlock, { code: node.value, lang, meta, title, highlightCode, copyToast })
    },
    thematicBreak: () => h('hr', { class: cls.e('hr') }),
    // 默认安全转义文本展示，绝不使用 innerHTML
    htmlBlock: (node) => h('pre', { class: cls.e('html-block') }, h('code', node.value)),
    htmlInline: (node) => h('code', { class: cls.e('html-inline') }, node.value),
    mathBlock: (node) => h(MdMath, { value: node.value, renderMath, copyToast }),
    // 行内公式直接走轻量 VNode（或 renderMath 钩子），不挂载独立 Vue 组件与剪贴板状态
    mathInline: (node) => {
      if (renderMath) {
        const custom = renderMath(node.value, false)
        if (custom !== null && custom !== undefined) {
          if (isTrustedHtml(custom)) {
            return h('span', { class: cls.e('math-inline'), innerHTML: custom.html })
          }
          return h('span', { class: cls.e('math-inline') }, custom)
        }
      }
      return h('code', { class: cls.e('math-inline') }, node.value)
    },
    table: (node, context) => {
      const headerRows: TableRowNode[] = []
      const bodyRows: TableRowNode[] = []
      for (const row of node.children) {
        if (row.header) headerRows.push(row)
        else bodyRows.push(row)
      }
      const sections: VNodeChild[] = []
      if (headerRows.length) sections.push(h('thead', renderMemoChildren(headerRows, context)))
      if (bodyRows.length) sections.push(h('tbody', renderMemoChildren(bodyRows, context)))
      return h(
        MdTable,
        { toMarkdown: () => serializeTableMarkdown(node), copyToast },
        { default: () => h('table', { class: cls.e('table') }, sections) }
      )
    },
    tableRow: (node, context) => {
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
      h('blockquote', { class: cls.e('blockquote') }, renderMemoChildren(node.children, context)),
    container: (node, context) => {
      const custom = callouts?.[node.name]
      const builtin = BUILTIN_CALLOUTS[node.name]
      const tone = custom?.tone ?? builtin?.tone ?? 'info'
      const icon = custom?.icon ?? builtin?.icon ?? InfoFilled
      const displayTitle = node.title || custom?.title || builtin?.title || node.name.toUpperCase()
      const toneClass = tone !== node.name ? cls.em('container', tone) : undefined
      return h('div', { class: [cls.e('container'), cls.em('container', node.name), toneClass] }, [
        h('div', { class: cls.e('container-title') }, [
          h(icon, { class: cls.e('container-icon') }),
          h('span', displayTitle)
        ]),
        h('div', { class: cls.e('container-body') }, renderMemoChildren(node.children, context))
      ])
    },
    list: (node, context) =>
      h(
        node.ordered ? 'ol' : 'ul',
        {
          start: node.ordered && node.start !== 1 ? node.start : undefined,
          class: [cls.e('list'), bem.is('ordered', node.ordered), bem.is('tight', node.tight)],
          style: node.ordered ? { '--u-ai-md-start': String(node.start - 1) } : undefined
        },
        renderMemoChildren(node.children, context)
      ),
    listItem: (node, context) => {
      const children = renderMemoChildren(node.children, context)
      if (node.checked === null) {
        return h('li', { class: cls.e('list-item') }, children)
      }
      return h(
        'li',
        { class: [cls.e('list-item'), bem.is('task'), bem.is('checked', !!node.checked)] },
        [
          h(
            'span',
            {
              class: cls.e('task-box'),
              role: 'checkbox',
              'aria-checked': node.checked,
              'aria-disabled': 'true'
            },
            node.checked ? h(Check, { class: cls.e('task-check') }) : undefined
          ),
          h('div', { class: cls.e('task-body') }, children)
        ]
      )
    }
  }

  if (!customRenderer) return defaults

  const merged: Record<string, unknown> = { ...defaults }
  for (const key of Object.keys(customRenderer) as AiMarkdownNodeType[]) {
    const customFn = customRenderer[key]
    if (customFn === undefined) {
      merged[key] = undefined
      continue
    }
    const defaultFn = defaults[key] as (
      node: MarkdownNode,
      context: RenderContext<VNodeChild>
    ) => VNodeChild
    merged[key] = (node: MarkdownNode, context: RenderContext<VNodeChild>) =>
      (customFn as AiMarkdownNodeRenderer)(node as never, context, () => defaultFn(node, context))
  }
  return merged as Renderer<VNodeChild>
}
