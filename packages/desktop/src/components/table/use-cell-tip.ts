import { onBeforeUnmount, shallowRef } from 'vue'

import type { TipAlign } from '../../types'

interface Options {
  /** 单元格选择器，事件委托用 */
  cellSelector: string
  /** 承载省略文本的内容容器选择器；未传或未找到时回退到单元格本身 */
  contentSelector?: string
  enabled: () => boolean
  /** 显示延迟（毫秒），避免鼠标快速掠过时闪烁 */
  delay?: number
}

/** 列对齐 → tip 横向对齐，让提示跟单元格文字对齐方式一致 */
const ALIGN_MAP: Record<string, TipAlign> = { left: 'start', center: 'center', right: 'end' }

/** 表格自建的展开/缩进节点，不视为自定义元素 */
const EXPAND_SELECTOR = '.u-table__expand-toggle, .u-table__expand-all'
const EXPAND_CLASSES = ['u-table__expand-toggle', 'u-table__expand-all', 'u-table__expand-space']

/**
 * 提取纯文本：仅允许文本节点与表格自建的展开/缩进节点，
 * 出现按钮、标签、图标、SVG 等任意其他元素即判定为非纯文本。
 */
function extractPlainText(container: HTMLElement): string | null {
  let text = ''
  const nodes = container.childNodes

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]!
    if (node.nodeType === Node.TEXT_NODE) {
      text += node.nodeValue ?? ''
      continue
    }
    if (node.nodeType === Node.COMMENT_NODE) continue
    if (node.nodeType === Node.ELEMENT_NODE) {
      const element = node as Element
      if (EXPAND_CLASSES.some((cls) => element.classList.contains(cls))) continue
      return null
    }
  }

  const result = text.trim()
  return result || null
}

/**
 * 单元格文本提示：整表只挂一个 tip，事件委托到根节点，不给每个单元格包 tip。
 * 只有纯文本且实际被截断（scrollWidth > clientWidth）的单元格才展示提示。
 */
export function useCellTip({ cellSelector, contentSelector, enabled, delay = 0 }: Options) {
  const visible = shallowRef(false)
  const trigger = shallowRef<HTMLElement>()
  const content = shallowRef('')
  const align = shallowRef<TipAlign>('center')

  /** 上次悬停的单元格：在单元格内部子元素间移动时早退，避免提示闪烁 */
  let hoverCell: HTMLElement | null = null
  let timer: ReturnType<typeof setTimeout> | undefined

  const hide = () => {
    clearTimeout(timer)
    visible.value = false
  }

  const tryShow = (targetCell: HTMLElement) => {
    if (!targetCell.isConnected) return hide()

    const contentEl =
      (contentSelector ? targetCell.querySelector<HTMLElement>(contentSelector) : null) ??
      targetCell
    const text = extractPlainText(contentEl)
    if (!text || contentEl.scrollWidth <= contentEl.clientWidth) return hide()

    // 列的 align 已反映在单元格的 is-left / is-center / is-right 类上
    const match = targetCell.className.match(/is-(left|center|right)/)
    align.value = ALIGN_MAP[match?.[1] ?? ''] ?? 'center'
    trigger.value = targetCell
    content.value = text
    visible.value = true
  }

  const handleMouseover = (e: MouseEvent) => {
    if (!enabled()) return

    const target = e.target
    if (!(target instanceof Element)) return

    // 悬停展开/收起按钮本身不弹提示，并重置悬停单元格以便移回内容时重新判定
    if (target.closest(EXPAND_SELECTOR)) {
      hoverCell = null
      hide()
      return
    }

    const cell = target.closest<HTMLElement>(cellSelector)
    if (cell === hoverCell) return
    hoverCell = cell

    if (!cell) return hide()

    // 跨列单元格（展开行）装的是整块自定义内容，纯文本拼接没有意义
    if (cell instanceof HTMLTableCellElement && cell.colSpan > 1) return hide()

    clearTimeout(timer)
    // 已弹出或无延迟时立即判定并跟随；否则等停留满 delay 再测量，避免快速划过时触发布局读取
    if (delay <= 0 || visible.value) tryShow(cell)
    else timer = setTimeout(() => tryShow(cell), delay)
  }

  const handleMouseleave = () => {
    hoverCell = null
    hide()
  }

  onBeforeUnmount(() => clearTimeout(timer))

  return { visible, trigger, content, align, handleMouseover, handleMouseleave }
}
