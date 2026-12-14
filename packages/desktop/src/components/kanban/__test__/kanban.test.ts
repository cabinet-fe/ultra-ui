// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick, ref } from 'vue'

import type { KanbanColumnItem } from '../../../types'
import UKanban from '../kanban.vue'

const defaultColumns: KanbanColumnItem[] = [
  {
    key: 'todo',
    title: '待办',
    items: [
      { id: 1, title: '任务 1' },
      { id: 2, title: '任务 2' }
    ]
  },
  { key: 'done', title: '已完成', items: [{ id: 3, title: '任务 3' }] },
  { key: 'archive', title: '归档', items: [] }
]

function mountKanban(
  props: Record<string, unknown> = {},
  columns: KanbanColumnItem[] = defaultColumns,
  slots: Record<string, any> = {},
  onUpdate?: (columns: KanbanColumnItem[]) => KanbanColumnItem[]
) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const model = ref(columns)
  const changes: KanbanColumnItem[][] = []

  const app = createApp({
    render() {
      return h(
        UKanban,
        {
          columns: model.value,
          ...props,
          'onUpdate:columns': (value: KanbanColumnItem[]) => {
            model.value = onUpdate ? onUpdate(value) : value
          },
          onChange: (value: KanbanColumnItem[]) => {
            changes.push(value)
          }
        },
        slots
      )
    }
  })

  app.mount(host)

  return {
    host,
    model,
    changes,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

function queryRoot(host: HTMLElement) {
  return host.querySelector<HTMLElement>('.u-kanban')!
}

function queryColumns(host: HTMLElement) {
  return [...host.querySelectorAll<HTMLElement>('.u-kanban__column')]
}

function queryCards(host: HTMLElement) {
  return [...host.querySelectorAll<HTMLElement>('.u-kanban__card')]
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

function dragEvent(type: string, y = 0) {
  return Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
    clientX: 10,
    clientY: y,
    dataTransfer: { dropEffect: 'move', effectAllowed: 'move', setData() {}, setDragImage() {} }
  })
}

/** 虚拟滚动 + 列表布局桩：滚动容器量到 480 高，卡片矩形按 DOM 顺序排布供拖拽库判定插入方向 */
function stubDragLayout() {
  const proto = HTMLElement.prototype
  const heightDesc = Object.getOwnPropertyDescriptor(proto, 'clientHeight')
  const rectDesc = Object.getOwnPropertyDescriptor(proto, 'getBoundingClientRect')

  Object.defineProperty(proto, 'clientHeight', {
    configurable: true,
    get() {
      if (this.classList?.contains('u-scroll__container')) return 480
      return heightDesc?.get ? heightDesc.get.call(this) : 0
    }
  })

  proto.getBoundingClientRect = function (this: HTMLElement) {
    const order = [...(this.closest('.u-kanban__track')?.children ?? [])].indexOf(this)
    const top = order < 0 ? 0 : order * 60
    return {
      x: 0,
      y: top,
      top,
      left: 0,
      right: 200,
      bottom: top + 50,
      width: 200,
      height: 50,
      toJSON() {}
    } as DOMRect
  }

  return () => {
    if (heightDesc) Object.defineProperty(proto, 'clientHeight', heightDesc)
    if (rectDesc) Object.defineProperty(proto, 'getBoundingClientRect', rectDesc)
  }
}

function findCard(host: HTMLElement, id: number, columnIndex?: number): HTMLElement {
  const scope = columnIndex === undefined ? host : queryColumns(host)[columnIndex]!
  const card = [...scope.querySelectorAll<HTMLElement>('.u-kanban__card')].find(
    (el) => el.textContent?.trim() === `任务 ${id}`
  )
  if (!card) throw new Error(`找不到卡片 ${id}`)
  return card
}

function startDrag(host: HTMLElement, id: number, columnIndex = 0) {
  const card = findCard(host, id, columnIndex)
  card
    .querySelector<HTMLElement>('.u-kanban__card-handle')!
    .dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }))
  card.dispatchEvent(dragEvent('dragstart'))
  return card
}

/** 悬停到目标卡片中部：无论被拖卡片在上方还是下方都满足插入判定 */
function hoverCard(host: HTMLElement, id: number, columnIndex = 0) {
  const target = findCard(host, id, columnIndex)
  const rect = target.getBoundingClientRect()
  target.dispatchEvent(dragEvent('dragover', rect.top + rect.height / 2))
}

/** 各列渲染出的卡片 id */
function cardIds(host: HTMLElement): number[][] {
  return queryColumns(host).map((column) =>
    [...column.querySelectorAll<HTMLElement>('.u-kanban__card')].map((card) =>
      Number(/任务 (\d+)/.exec(card.textContent ?? '')![1])
    )
  )
}

/** 每列内部无重复，且整体卡片集合与期望一致 */
function expectCardSet(ids: number[][], expected: number[]) {
  ids.forEach((column) => expect(new Set(column).size).toBe(column.length))
  expect(ids.flat().sort((a, b) => a - b)).toEqual([...expected].sort((a, b) => a - b))
}

describe('UKanban', () => {
  it('基础渲染：列、列头标题、计数徽标与卡片', async () => {
    const { host, unmount } = mountKanban()
    await nextTick()

    try {
      const root = queryRoot(host)
      expect(root).toBeTruthy()

      const columns = queryColumns(host)
      expect(columns.length).toBe(3)

      const titles = [...host.querySelectorAll('.u-kanban__column-title')].map(
        (el) => el.textContent
      )
      expect(titles).toEqual(['待办', '已完成', '归档'])

      const counts = [...host.querySelectorAll('.u-kanban__column-count')].map(
        (el) => el.textContent
      )
      expect(counts).toEqual(['2', '1', '0'])

      const cards = queryCards(host)
      expect(cards.length).toBe(3)
      expect(cards[0]!.textContent).toContain('任务 1')
      const handle = cards[0]!.querySelector('.u-kanban__card-handle')
      expect(handle?.querySelectorAll('circle').length).toBe(6)
    } finally {
      unmount()
    }
  })

  it('空列渲染占位文案，自定义 placeholder 生效', async () => {
    const { host, unmount } = mountKanban({ placeholder: '拖卡片到这里' })
    await nextTick()

    try {
      const empties = [...host.querySelectorAll('.u-kanban__empty')]
      expect(empties.length).toBe(1)
      expect(empties[0]!.textContent).toBe('拖卡片到这里')
      // 空列的卡片容器仍存在，作为拖放目标
      expect(queryColumns(host)[2]!.querySelector('.u-kanban__cards')).toBeTruthy()
    } finally {
      unmount()
    }
  })

  it('countable 为 false 时不显示计数徽标', async () => {
    const { host, unmount } = mountKanban({ countable: false })
    await nextTick()

    try {
      expect(host.querySelector('.u-kanban__column-count')).toBeNull()
    } finally {
      unmount()
    }
  })

  it('支持自定义 cardKey 与 titleKey', async () => {
    const columns: KanbanColumnItem[] = [
      {
        key: 'list',
        name: '自定义列',
        items: [
          { no: 'a', name: '卡片 A' },
          { no: 'b', name: '卡片 B' }
        ]
      }
    ]
    const { host, unmount } = mountKanban({ cardKey: 'no', titleKey: 'name' }, columns)
    await nextTick()

    try {
      expect(host.querySelector('.u-kanban__column-title')!.textContent).toBe('自定义列')

      const cards = queryCards(host)
      expect(cards.length).toBe(2)
      expect(cards[0]!.textContent).toContain('卡片 A')
      expect(cards[1]!.textContent).toContain('卡片 B')
    } finally {
      unmount()
    }
  })

  it('header / card / empty 插槽自定义内容', async () => {
    const { host, unmount } = mountKanban({}, defaultColumns, {
      header: ({ column, count }: { column: KanbanColumnItem; count: number }) =>
        h('span', { class: 'custom-header' }, `${column.title}(${count})`),
      card: ({ card }: { card: Record<string, any> }) =>
        h('span', { class: 'custom-card' }, `#${card.id} ${card.title}`),
      empty: ({ column }: { column: KanbanColumnItem }) =>
        h('span', { class: 'custom-empty' }, `${column.title}空`)
    })
    await nextTick()

    try {
      const headers = [...host.querySelectorAll('.custom-header')].map((el) => el.textContent)
      expect(headers).toEqual(['待办(2)', '已完成(1)', '归档(0)'])

      const cards = [...host.querySelectorAll('.custom-card')].map((el) => el.textContent)
      expect(cards).toEqual(['#1 任务 1', '#2 任务 2', '#3 任务 3'])

      expect(host.querySelector('.custom-empty')!.textContent).toBe('归档空')
    } finally {
      unmount()
    }
  })

  it('disabled 时根节点带 is-disabled 类名', async () => {
    const { host, unmount } = mountKanban({ disabled: true })
    await nextTick()

    try {
      expect(queryRoot(host).classList.contains('is-disabled')).toBe(true)
    } finally {
      unmount()
    }
  })

  it('外部替换 columns 数据视图响应更新', async () => {
    const { host, model, unmount } = mountKanban()
    await nextTick()

    try {
      expect(queryCards(host).length).toBe(3)

      model.value = [{ key: 'only', title: '唯一列', items: [{ id: 9, title: '新卡片' }] }]
      await nextTick()

      expect(queryColumns(host).length).toBe(1)
      expect(queryCards(host).length).toBe(1)
      expect(queryCards(host)[0]!.textContent).toContain('新卡片')
      // 原空列占位消失
      expect(host.querySelector('.u-kanban__empty')).toBeNull()
    } finally {
      unmount()
    }
  })

  it('不等高卡片排序后按各自高度重排，不互相重叠', async () => {
    const proto = HTMLElement.prototype
    const heightDesc = Object.getOwnPropertyDescriptor(proto, 'clientHeight')
    const OriginalRO = globalThis.ResizeObserver

    Object.defineProperty(proto, 'clientHeight', {
      configurable: true,
      get() {
        if (this.classList?.contains('u-scroll__container')) return 480
        return heightDesc?.get ? heightDesc.get.call(this) : 0
      }
    })

    class HeightObserver {
      constructor(private cb: ResizeObserverCallback) {}
      observe(target: Element) {
        const card = target.classList.contains('u-kanban__card')
        const blockSize = !card ? 0 : target.textContent?.includes('撑开') ? 80 : 40
        const box = { inlineSize: 200, blockSize }
        const entry = {
          target,
          borderBoxSize: [box],
          contentBoxSize: [box],
          devicePixelContentBoxSize: [box],
          contentRect: {
            width: 200,
            height: blockSize,
            top: 0,
            left: 0,
            bottom: blockSize,
            right: 200,
            x: 0,
            y: 0,
            toJSON() {
              return {}
            }
          }
        } as unknown as ResizeObserverEntry
        queueMicrotask(() => this.cb([entry], this as unknown as ResizeObserver))
      }
      unobserve() {}
      disconnect() {}
    }
    globalThis.ResizeObserver = HeightObserver as unknown as typeof ResizeObserver

    const items = Array.from({ length: 12 }, (_, index) => ({
      id: index + 1,
      title:
        index % 8 === 0
          ? `需求 ${index + 1}：这是一条比较长的卡片标题，用来把行高撑开`
          : `需求 ${index + 1}`
    }))
    const { host, model, unmount } = mountKanban({}, [{ key: 'todo', title: '需求', items }])
    const top = (el: HTMLElement) => Number.parseFloat(el.style.top)

    async function untilTops(ready: (tops: number[], cards: HTMLElement[]) => boolean) {
      let last = ''
      for (let i = 0; i < 10; i++) {
        await nextTick()
        const cards = queryCards(host)
        const tops = cards.map(top)
        last = tops.join(',')
        if (cards.length >= 3 && ready(tops, cards)) return cards
      }
      throw new Error(`位置未收敛：${last}`)
    }

    try {
      const before = await untilTops((tops) => tops[0] === 0 && tops[1]! >= 80)
      const gap = top(before[1]!) - 80

      model.value = [
        { key: 'todo', title: '需求', items: [items[1]!, items[0]!, ...items.slice(2)] }
      ]

      const after = await untilTops(
        (tops) => tops[1]! - tops[0]! === 40 + gap && tops[2]! - tops[1]! === 80 + gap
      )
      expect(after[0]!.textContent).toContain('需求 2')
      expect(after[1]!.textContent).toContain('需求 1')
      expect(after[2]!.textContent).toContain('需求 3')
      expect(top(after[1]!) + 80).toBeLessThanOrEqual(top(after[2]!))
    } finally {
      unmount()
      if (heightDesc) Object.defineProperty(proto, 'clientHeight', heightDesc)
      globalThis.ResizeObserver = OriginalRO
    }
  })

  it('change 在松手后触发一次，dragover 进入目标列时不触发', async () => {
    const { host, changes, unmount } = mountKanban()
    await nextTick()
    const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
    const dragEvent = (type: string) =>
      Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
        clientX: 0,
        clientY: 0,
        dataTransfer: { dropEffect: 'move', effectAllowed: 'move', setData() {}, setDragImage() {} }
      })

    try {
      const columns = queryColumns(host)
      const sourceCard = columns[0]!.querySelector<HTMLElement>('.u-kanban__card')!
      sourceCard
        .querySelector<HTMLElement>('.u-kanban__card-handle')!
        .dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }))
      sourceCard.dispatchEvent(dragEvent('dragstart'))
      await tick()

      columns[1]!
        .querySelector<HTMLElement>('.u-kanban__card')!
        .dispatchEvent(dragEvent('dragover'))
      await nextTick()
      await tick()
      // 拖拽尚未结束，此时触发 change 会让消费者在拖拽中途落库回填
      expect(changes.length).toBe(0)

      columns[1]!.querySelector<HTMLElement>('.u-kanban__track')!.dispatchEvent(dragEvent('drop'))
      await tick()
      sourceCard.dispatchEvent(dragEvent('dragend'))
      await tick()

      expect(changes.length).toBe(1)
      const [todo, done] = changes[0]!
      expect(todo!.items.map((card) => card.id)).toEqual([2])
      expect(done!.items.map((card) => card.id).sort()).toEqual([1, 3])
    } finally {
      unmount()
    }
  })

  it('列内排序在松手后只发一次 change，结果为排序后的顺序', async () => {
    const proto = HTMLElement.prototype
    const rectDesc = Object.getOwnPropertyDescriptor(proto, 'getBoundingClientRect')
    // 拖拽库按 getBoundingClientRect 判定插入方向，happy-dom 默认全为 0，这里给出上下排布
    proto.getBoundingClientRect = function (this: HTMLElement) {
      const order = [...(this.closest('.u-kanban__track')?.children ?? [])].indexOf(this)
      const top = order < 0 ? 0 : order * 60
      return {
        x: 0,
        y: top,
        top,
        left: 0,
        right: 200,
        bottom: top + 50,
        width: 200,
        height: 50,
        toJSON() {}
      } as DOMRect
    }

    const { host, changes, unmount } = mountKanban()
    await nextTick()
    const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
    const dragEvent = (type: string, y: number) =>
      Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
        clientX: 10,
        clientY: y,
        dataTransfer: { dropEffect: 'move', effectAllowed: 'move', setData() {}, setDragImage() {} }
      })

    try {
      const track = queryColumns(host)[0]!.querySelector<HTMLElement>('.u-kanban__track')!
      const cards = [...track.querySelectorAll<HTMLElement>('.u-kanban__card')]
      cards[0]!
        .querySelector<HTMLElement>('.u-kanban__card-handle')!
        .dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }))
      cards[0]!.dispatchEvent(dragEvent('dragstart', 0))
      await tick()

      cards[1]!.dispatchEvent(dragEvent('dragover', 70))
      await nextTick()
      await tick()
      expect(changes.length).toBe(0)

      track.dispatchEvent(dragEvent('drop', 70))
      await tick()
      cards[0]!.dispatchEvent(dragEvent('dragend', 70))
      await tick()

      expect(changes.length).toBe(1)
      expect(changes[0]![0]!.items.map((card) => card.id)).toEqual([2, 1])
    } finally {
      unmount()
      if (rectDesc) Object.defineProperty(proto, 'getBoundingClientRect', rectDesc)
    }
  })

  it('虚拟滚动下拖拽期间外部替换数据，列不被清空且松手后结果按新对象写回', async () => {
    const proto = HTMLElement.prototype
    const heightDesc = Object.getOwnPropertyDescriptor(proto, 'clientHeight')

    Object.defineProperty(proto, 'clientHeight', {
      configurable: true,
      get() {
        if (this.classList?.contains('u-scroll__container')) return 480
        return heightDesc?.get ? heightDesc.get.call(this) : 0
      }
    })

    const columns: KanbanColumnItem[] = [
      {
        key: 'todo',
        title: '待办',
        items: [
          { id: 1, title: '任务 1' },
          { id: 2, title: '任务 2' }
        ]
      },
      { key: 'done', title: '已完成', items: [{ id: 3, title: '任务 3' }] }
    ]
    const { host, model, changes, unmount } = mountKanban({}, columns)
    await nextTick()
    const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
    const dragEvent = (type: string) =>
      Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
        clientX: 0,
        clientY: 0,
        dataTransfer: { dropEffect: 'move', effectAllowed: 'move', setData() {}, setDragImage() {} }
      })
    const cardsPerColumn = () =>
      queryColumns(host).map((el) => el.querySelectorAll('.u-kanban__card').length)

    try {
      await tick()
      expect(cardsPerColumn()).toEqual([2, 1])

      const sourceCard = queryColumns(host)[0]!.querySelector<HTMLElement>('.u-kanban__card')!
      sourceCard
        .querySelector<HTMLElement>('.u-kanban__card-handle')!
        .dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }))
      sourceCard.dispatchEvent(dragEvent('dragstart'))
      await tick()

      // 拖拽途中整体替换为等价的新对象（等同落库回填 / WS 推送）
      model.value = JSON.parse(JSON.stringify(model.value))
      await nextTick()
      await tick()
      expect(cardsPerColumn()).toEqual([2, 1])

      const track = queryColumns(host)[1]!.querySelector<HTMLElement>('.u-kanban__track')!
      queryColumns(host)[1]!
        .querySelector<HTMLElement>('.u-kanban__card')!
        .dispatchEvent(dragEvent('dragover'))
      await nextTick()
      await tick()
      track.dispatchEvent(dragEvent('drop'))
      await tick()
      sourceCard.dispatchEvent(dragEvent('dragend'))
      await tick()

      // 再推一次更新仍能正常渲染，不会永久卡在失效的冻结窗口上
      model.value = JSON.parse(JSON.stringify(model.value))
      await nextTick()
      await tick()
      expect(cardsPerColumn()).toEqual([1, 2])
      expect(changes.length).toBe(1)
      const after = changes[0]!
      expect(after[0]!.items.map((card) => card.id)).toEqual([2])
      expect(after[1]!.items.map((card) => card.id).sort()).toEqual([1, 3])
    } finally {
      unmount()
      if (heightDesc) Object.defineProperty(proto, 'clientHeight', heightDesc)
    }
  })

  it('同页两个看板互拖时各自只发一次 change', async () => {
    const proto = HTMLElement.prototype
    const rectDesc = Object.getOwnPropertyDescriptor(proto, 'getBoundingClientRect')
    proto.getBoundingClientRect = function (this: HTMLElement) {
      const order = [...(this.closest('.u-kanban__track')?.children ?? [])].indexOf(this)
      const top = order < 0 ? 0 : order * 60
      return {
        x: 0,
        y: top,
        top,
        left: 0,
        right: 200,
        bottom: top + 50,
        width: 200,
        height: 50,
        toJSON() {}
      } as DOMRect
    }

    const apps = [[{ id: 1, title: '任务 1' }], [{ id: 2, title: '任务 2' }]].map((items) =>
      mountKanban({}, [{ key: 'list', title: '列表', items }])
    )
    await nextTick()
    const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
    const dragEvent = (type: string, y = 0) =>
      Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
        clientX: 10,
        clientY: y,
        dataTransfer: { dropEffect: 'move', effectAllowed: 'move', setData() {}, setDragImage() {} }
      })

    try {
      const [first, second] = apps
      const sourceCard = first!.host.querySelector<HTMLElement>('.u-kanban__card')!
      sourceCard
        .querySelector<HTMLElement>('.u-kanban__card-handle')!
        .dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }))
      sourceCard.dispatchEvent(dragEvent('dragstart'))
      await tick()

      second!.host
        .querySelector<HTMLElement>('.u-kanban__card')!
        .dispatchEvent(dragEvent('dragover', 40))
      await nextTick()
      await tick()
      expect(first!.changes.length).toBe(0)
      expect(second!.changes.length).toBe(0)

      second!.host
        .querySelector<HTMLElement>('.u-kanban__track')!
        .dispatchEvent(dragEvent('drop', 40))
      await tick()
      sourceCard.dispatchEvent(dragEvent('dragend', 40))
      await tick()
      await nextTick()

      // 拖拽终点的看板也会发 change（各列 onDragend 只在拖拽起点触发，漏掉它那一半变更）
      expect(first!.changes.length).toBe(1)
      expect(second!.changes.length).toBe(1)
      expect(first!.model.value[0]!.items).toHaveLength(0)
      expect(second!.model.value[0]!.items.map((card) => card.id).sort()).toEqual([1, 2])
    } finally {
      apps.forEach((board) => board.unmount())
      if (rectDesc) Object.defineProperty(proto, 'getBoundingClientRect', rectDesc)
    }
  })

  it('跨列拖拽未放下时目标列卡片保留占位隐藏，放下后恢复显示', async () => {
    const { host, unmount } = mountKanban()
    await nextTick()
    const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
    const dragEvent = (type: string) =>
      Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
        clientX: 0,
        clientY: 0,
        dataTransfer: { dropEffect: 'move', effectAllowed: 'move', setData() {}, setDragImage() {} }
      })

    try {
      const columns = queryColumns(host)
      const sourceCard = columns[0]!.querySelector<HTMLElement>('.u-kanban__card')!
      sourceCard
        .querySelector<HTMLElement>('.u-kanban__card-handle')!
        .dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }))
      sourceCard.dispatchEvent(dragEvent('dragstart'))
      await tick()

      columns[1]!
        .querySelector<HTMLElement>('.u-kanban__card')!
        .dispatchEvent(dragEvent('dragover'))
      await nextTick()
      await tick()

      const movedCard = [...columns[1]!.querySelectorAll<HTMLElement>('.u-kanban__card')].find(
        (el) => el.textContent?.includes('任务 1')
      )!
      expect(movedCard.classList.contains('u-dnd-placeholder')).toBe(true)

      columns[1]!.querySelector<HTMLElement>('.u-kanban__track')!.dispatchEvent(dragEvent('drop'))
      await new Promise((resolve) => requestAnimationFrame(resolve))
      await tick()
      expect(movedCard.classList.contains('u-dnd-placeholder')).toBe(false)
    } finally {
      unmount()
    }
  })

  it('虚拟滚动下同列拖拽擦过相邻列再拖回，连续排序不产生重复卡片', async () => {
    const restore = stubDragLayout()
    const columns: KanbanColumnItem[] = [
      {
        key: 'todo',
        title: '待办',
        items: [1, 2, 3, 4].map((id) => ({ id, title: `任务 ${id}` }))
      },
      { key: 'done', title: '已完成', items: [{ id: 5, title: '任务 5' }] },
      { key: 'archive', title: '归档', items: [] }
    ]
    const { host, model, changes, unmount } = mountKanban({}, columns)

    try {
      await nextTick()
      await tick()
      expect(cardIds(host)).toEqual([[1, 2, 3, 4], [5], []])

      const dragged = startDrag(host, 1)
      await tick()

      // 擦过相邻列：卡片被转出源列，源列 items 随之重建
      hoverCard(host, 5, 1)
      await nextTick()
      await tick()
      expect(cardIds(host)[0]).toEqual([2, 3, 4])
      expectCardSet(cardIds(host), [1, 2, 3, 4, 5])

      // 拖回源列：被拖卡片必须仍在窗口冻结集合里，能重新渲染
      hoverCard(host, 2, 0)
      await nextTick()
      await tick()
      expectCardSet(cardIds(host), [1, 2, 3, 4, 5])
      expect(cardIds(host)[0]).toContain(1)

      // 原列内反复上下排序，每次都不得多出卡片
      for (let i = 0; i < 3; i++) {
        hoverCard(host, 3, 0)
        await nextTick()
        await tick()
        expectCardSet(cardIds(host), [1, 2, 3, 4, 5])
        hoverCard(host, 2, 0)
        await nextTick()
        await tick()
        expectCardSet(cardIds(host), [1, 2, 3, 4, 5])
        expect(cardIds(host).map((column) => column.length)).toEqual([4, 1, 0])
      }

      queryColumns(host)[0]!
        .querySelector<HTMLElement>('.u-kanban__track')!
        .dispatchEvent(dragEvent('drop', 10))
      await tick()
      dragged.dispatchEvent(dragEvent('dragend', 10))
      await tick()

      expect(changes.length).toBe(1)
      expectCardSet(
        changes[0]!.map((column) => column.items.map((card) => card.id)),
        [1, 2, 3, 4, 5]
      )
      expect(changes[0]!.map((column) => column.items.map((card) => card.id))).toEqual(
        model.value.map((column) => column.items.map((card) => card.id))
      )
    } finally {
      unmount()
      restore()
    }
  })

  it('虚拟滚动下拖拽期间消费者改写卡片字段并换新对象，不产生重复卡片', async () => {
    const restore = stubDragLayout()
    const columns: KanbanColumnItem[] = [
      { key: 'todo', title: '待办', items: [1, 2, 3, 4].map((id) => ({ id, title: `任务 ${id}` })) }
    ]
    // 消费方在 update:columns 里重算排序字段并整批换新对象
    const { host, model, changes, unmount } = mountKanban({}, columns, {}, (value) =>
      value.map((column) => ({
        ...column,
        items: column.items.map((card, index) => ({
          ...card,
          sortOrder: index,
          updatedAt: Date.now()
        }))
      }))
    )

    try {
      await nextTick()
      await tick()
      expect(cardIds(host)).toEqual([[1, 2, 3, 4]])

      const dragged = startDrag(host, 2)
      await tick()

      // 拖拽期间外部推送字段更新（WS），只换对象不改顺序
      model.value = model.value.map((column) => ({
        ...column,
        items: column.items.map((card) => ({ ...card, updatedAt: Date.now() + 1 }))
      }))
      await nextTick()
      await tick()
      expectCardSet(cardIds(host), [1, 2, 3, 4])

      for (let i = 0; i < 3; i++) {
        hoverCard(host, 3, 0)
        await nextTick()
        await tick()
        expectCardSet(cardIds(host), [1, 2, 3, 4])
        expect(cardIds(host)[0]!.length).toBe(4)

        hoverCard(host, 1, 0)
        await nextTick()
        await tick()
        expectCardSet(cardIds(host), [1, 2, 3, 4])
        expect(cardIds(host)[0]!.length).toBe(4)
      }

      queryColumns(host)[0]!
        .querySelector<HTMLElement>('.u-kanban__track')!
        .dispatchEvent(dragEvent('drop', 10))
      await tick()
      dragged.dispatchEvent(dragEvent('dragend', 10))
      await tick()

      expect(changes.length).toBe(1)
      const result = changes[0]![0]!.items
      expectCardSet([result.map((card) => card.id)], [1, 2, 3, 4])
      expect(result.map((card) => card.sortOrder)).toEqual([0, 1, 2, 3])
      expect(result.map((card) => card.id)).toEqual(model.value[0]!.items.map((card) => card.id))
    } finally {
      unmount()
      restore()
    }
  })

  it('虚拟滚动下跨列拖入目标列与空列后再排序，不产生重复卡片', async () => {
    const restore = stubDragLayout()
    const columns: KanbanColumnItem[] = [
      { key: 'todo', title: '待办', items: [1, 2, 3].map((id) => ({ id, title: `任务 ${id}` })) },
      { key: 'done', title: '已完成', items: [4, 5].map((id) => ({ id, title: `任务 ${id}` })) },
      { key: 'archive', title: '归档', items: [] }
    ]
    const { host, changes, unmount } = mountKanban({}, columns)

    try {
      await nextTick()
      await tick()
      expect(cardIds(host)).toEqual([[1, 2, 3], [4, 5], []])

      // 拖入带虚拟窗口的目标列，再在目标列内排序
      let dragged = startDrag(host, 1)
      await tick()
      hoverCard(host, 4, 1)
      await nextTick()
      await tick()
      expect(cardIds(host)[1]).toContain(1)
      expectCardSet(cardIds(host), [1, 2, 3, 4, 5])

      for (let i = 0; i < 2; i++) {
        hoverCard(host, 4, 1)
        await nextTick()
        await tick()
        expectCardSet(cardIds(host), [1, 2, 3, 4, 5])
        hoverCard(host, 5, 1)
        await nextTick()
        await tick()
        expectCardSet(cardIds(host), [1, 2, 3, 4, 5])
        expect(cardIds(host)[1]!.length).toBe(3)
      }

      queryColumns(host)[1]!
        .querySelector<HTMLElement>('.u-kanban__track')!
        .dispatchEvent(dragEvent('drop', 70))
      await tick()
      dragged.dispatchEvent(dragEvent('dragend', 70))
      await tick()
      expect(changes.length).toBe(1)

      // 拖入空列：新卡片要立刻渲染出来
      dragged = startDrag(host, 2)
      await tick()
      queryColumns(host)[2]!
        .querySelector<HTMLElement>('.u-kanban__track')!
        .dispatchEvent(dragEvent('dragover'))
      await nextTick()
      await tick()
      expect(cardIds(host)[2]).toEqual([2])
      queryColumns(host)[2]!
        .querySelector<HTMLElement>('.u-kanban__track')!
        .dispatchEvent(dragEvent('drop'))
      await tick()
      dragged.dispatchEvent(dragEvent('dragend'))
      await tick()
      expect(changes.length).toBe(2)
      expectCardSet(cardIds(host), [1, 2, 3, 4, 5])

      // 再拖一张进该列，并在窗口冻结的列内继续排序
      dragged = startDrag(host, 3)
      await tick()
      hoverCard(host, 2, 2)
      await nextTick()
      await tick()
      expectCardSet(cardIds(host), [1, 2, 3, 4, 5])
      hoverCard(host, 2, 2)
      await nextTick()
      await tick()
      expectCardSet(cardIds(host), [1, 2, 3, 4, 5])
      expect(cardIds(host)[2]!.length).toBe(2)

      queryColumns(host)[2]!
        .querySelector<HTMLElement>('.u-kanban__track')!
        .dispatchEvent(dragEvent('drop', 70))
      await tick()
      dragged.dispatchEvent(dragEvent('dragend', 70))
      await tick()
      expect(changes.length).toBe(3)
      expectCardSet(cardIds(host), [1, 2, 3, 4, 5])
      expect(cardIds(host).map((column) => column.length)).toEqual([0, 3, 2])
    } finally {
      unmount()
      restore()
    }
  })
})
