// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp } from 'vue'

import { useCellTip } from '../use-cell-tip'

let tip: ReturnType<typeof useCellTip>
let app: ReturnType<typeof createApp> | undefined

beforeEach(() => {
  document.body.innerHTML = ''
})

function unmount() {
  app?.unmount()
  app = undefined
  document.body.innerHTML = ''
}

afterEach(() => {
  unmount()
  vi.useRealTimers()
})

function setOverflow(el: HTMLElement, overflow: boolean) {
  Object.defineProperties(el, {
    scrollWidth: { configurable: true, value: overflow ? 200 : 120 },
    clientWidth: { configurable: true, value: 120 }
  })
}

function createCell(className = 'u-table__cell is-left') {
  const cell = document.createElement('td')
  cell.className = className
  return cell
}

function createContent(cell: HTMLElement, text?: string) {
  const content = document.createElement('div')
  content.className = 'u-table__cell-content'
  if (text !== undefined) content.textContent = text
  cell.appendChild(content)
  return content
}

function mountTip(
  cell: HTMLElement,
  options: { contentSelector?: string; delay?: number; enabled?: () => boolean } = {}
) {
  document.body.appendChild(cell)

  const host = document.createElement('div')
  document.body.appendChild(host)
  app = createApp({
    setup() {
      tip = useCellTip({
        cellSelector: '.u-table__cell',
        contentSelector: options.contentSelector,
        enabled: options.enabled ?? (() => true),
        delay: options.delay ?? 0
      })
      return () => null
    }
  })
  app.mount(host)

  const hover = (target: EventTarget = cell) => {
    const e = new MouseEvent('mouseover')
    Object.defineProperty(e, 'target', { value: target })
    tip.handleMouseover(e)
  }

  return { hover, tip }
}

describe('useCellTip', () => {
  it('纯文本真实溢出时展示完整文本', () => {
    const cell = createCell()
    const content = createContent(cell, '很长很长很长的文本')
    setOverflow(content, true)
    const { hover } = mountTip(cell, { contentSelector: '.u-table__cell-content' })

    hover(content)

    expect(tip.visible.value).toBe(true)
    expect(tip.trigger.value).toBe(cell)
    expect(tip.content.value).toBe('很长很长很长的文本')
  })

  it('纯文本未溢出时不展示提示', () => {
    const cell = createCell()
    const content = createContent(cell, '短文本')
    setOverflow(content, false)
    const { hover } = mountTip(cell, { contentSelector: '.u-table__cell-content' })

    hover(content)

    expect(tip.visible.value).toBe(false)
  })

  it('contentSelector 未命中也回退到单元格本身判定溢出', () => {
    const cell = createCell()
    cell.textContent = '直接文本'
    setOverflow(cell, true)
    const { hover } = mountTip(cell, { contentSelector: '.u-table__cell-content' })

    hover()

    expect(tip.visible.value).toBe(true)
    expect(tip.content.value).toBe('直接文本')
  })

  it('按钮单元格即使溢出也不展示提示', () => {
    const cell = createCell()
    const content = createContent(cell, '按钮文本')
    const button = document.createElement('button')
    button.textContent = '操作'
    content.appendChild(button)
    setOverflow(content, true)
    const { hover } = mountTip(cell, { contentSelector: '.u-table__cell-content' })

    hover(content)

    expect(tip.visible.value).toBe(false)
  })

  it('标签单元格即使溢出也不展示提示', () => {
    const cell = createCell()
    const content = createContent(cell, '标签文本')
    const tag = document.createElement('span')
    tag.className = 'u-tag'
    tag.textContent = '在职'
    content.appendChild(tag)
    setOverflow(content, true)
    const { hover } = mountTip(cell, { contentSelector: '.u-table__cell-content' })

    hover(content)

    expect(tip.visible.value).toBe(false)
  })

  it('SVG 图形单元格即使溢出也不展示提示', () => {
    const cell = createCell()
    const content = createContent(cell, '图形文本')
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    content.appendChild(svg)
    setOverflow(content, true)
    const { hover } = mountTip(cell, { contentSelector: '.u-table__cell-content' })

    hover(content)

    expect(tip.visible.value).toBe(false)
  })

  it('带树形展开按钮的纯文本溢出时提示只含纯文本，悬停展开按钮本身不弹', () => {
    const cell = createCell()
    const content = createContent(cell)
    const toggle = document.createElement('button')
    toggle.className = 'u-table__expand-toggle'
    toggle.textContent = '展开'
    content.appendChild(toggle)

    const space = document.createElement('i')
    space.className = 'u-table__expand-space'
    content.appendChild(space)

    content.appendChild(document.createTextNode('很长很长很长的树节点文本'))
    setOverflow(content, true)

    const { hover } = mountTip(cell, { contentSelector: '.u-table__cell-content' })

    hover(content)
    expect(tip.visible.value).toBe(true)
    expect(tip.content.value).toBe('很长很长很长的树节点文本')

    hover(toggle)
    expect(tip.visible.value).toBe(false)
  })

  it('注释节点不影响纯文本判定与拼接', () => {
    const cell = createCell()
    cell.appendChild(document.createTextNode('  前缀'))
    cell.appendChild(document.createComment('vue comment'))
    cell.appendChild(document.createTextNode('后缀  '))
    setOverflow(cell, true)
    const { hover } = mountTip(cell)

    hover()

    expect(tip.visible.value).toBe(true)
    expect(tip.content.value).toBe('前缀后缀')
  })

  it('跨列单元格（展开行）不展示提示', () => {
    const cell = createCell()
    cell.textContent = '很长很长很长的文本'
    setOverflow(cell, true)
    Object.defineProperty(cell, 'colSpan', { value: 3 })
    const { hover } = mountTip(cell)

    hover()

    expect(tip.visible.value).toBe(false)
  })

  it('提示横向对齐跟随单元格的列对齐', () => {
    for (const [cls, expected] of [
      ['is-left', 'start'],
      ['is-center', 'center'],
      ['is-right', 'end']
    ] as const) {
      const cell = createCell(`u-table__cell ${cls}`)
      cell.textContent = '很长很长很长的文本'
      setOverflow(cell, true)
      const { hover } = mountTip(cell)
      hover()
      expect(tip.align.value).toBe(expected)
      unmount()
    }
  })

  it('未启用时完全不响应', () => {
    const cell = createCell()
    cell.textContent = '很长很长很长的文本'
    setOverflow(cell, true)
    const { hover } = mountTip(cell, { enabled: () => false })

    hover()

    expect(tip.visible.value).toBe(false)
  })

  it('鼠标移出表格时收起提示', () => {
    const cell = createCell()
    cell.textContent = '很长很长很长的文本'
    setOverflow(cell, true)
    const { hover } = mountTip(cell)

    hover()
    expect(tip.visible.value).toBe(true)

    tip.handleMouseleave()
    expect(tip.visible.value).toBe(false)
  })

  it('延迟到期后才弹出，延迟期间离开则不弹', () => {
    vi.useFakeTimers()
    const cell = createCell()
    cell.textContent = '很长很长很长的文本'
    setOverflow(cell, true)
    const { hover } = mountTip(cell, { delay: 200 })

    hover()
    expect(tip.visible.value).toBe(false)
    vi.advanceTimersByTime(200)
    expect(tip.visible.value).toBe(true)

    tip.handleMouseleave()
    hover()
    vi.advanceTimersByTime(100)
    tip.handleMouseleave()
    vi.advanceTimersByTime(200)
    expect(tip.visible.value).toBe(false)
  })

  it('延迟期间快速掠过不触发 scrollWidth 布局测量，停留满延迟才测一次', () => {
    vi.useFakeTimers()
    const cell = createCell()
    const content = createContent(cell, '很长很长很长的文本')
    const scrollWidthGetter = vi.fn(() => 200)
    Object.defineProperties(content, {
      scrollWidth: { configurable: true, get: scrollWidthGetter },
      clientWidth: { configurable: true, value: 120 }
    })
    const { hover } = mountTip(cell, { contentSelector: '.u-table__cell-content', delay: 200 })

    hover(content)
    vi.advanceTimersByTime(100)
    tip.handleMouseleave()
    vi.advanceTimersByTime(200)
    expect(scrollWidthGetter).not.toHaveBeenCalled()
    expect(tip.visible.value).toBe(false)

    hover(content)
    vi.advanceTimersByTime(200)
    expect(scrollWidthGetter).toHaveBeenCalledTimes(1)
    expect(tip.visible.value).toBe(true)
  })

  it('延迟期间单元格被移除时不弹提示；已弹出时切到短文本单元格立即收起', () => {
    vi.useFakeTimers()
    const longCell = createCell()
    const longContent = createContent(longCell, '很长很长很长的文本')
    setOverflow(longContent, true)

    const shortCell = createCell()
    const shortContent = createContent(shortCell, '短文本')
    setOverflow(shortContent, false)
    document.body.appendChild(shortCell)

    const { hover } = mountTip(longCell, { contentSelector: '.u-table__cell-content', delay: 200 })

    hover(longContent)
    vi.advanceTimersByTime(200)
    expect(tip.visible.value).toBe(true)

    hover(shortContent)
    expect(tip.visible.value).toBe(false)

    hover(longContent)
    longCell.remove()
    vi.advanceTimersByTime(200)
    expect(tip.visible.value).toBe(false)
  })
})
