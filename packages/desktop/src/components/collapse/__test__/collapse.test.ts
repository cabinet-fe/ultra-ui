// @vitest-environment happy-dom

import { describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, ref, unref, type Ref } from 'vue'

import UCollapseItem from '../collapse-item.vue'
import UCollapse from '../collapse.vue'

type CollapseTestItem = { value: string; title: string }

function mountCollapse(
  props: Record<string, unknown> = {},
  items: CollapseTestItem[] | Ref<CollapseTestItem[]> = [
    { value: 'a', title: 'Title A' },
    { value: 'b', title: 'Title B' }
  ]
) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const model = ref(props.modelValue)
  // update:modelValue 与 change 的先后顺序由同一数组记录
  const events: string[] = []
  const changes: unknown[] = []
  const app = createApp({
    render() {
      return h(
        UCollapse,
        {
          ...props,
          modelValue: model.value,
          'onUpdate:modelValue': (value: any) => {
            events.push('update')
            model.value = value
          },
          onChange: (value: any) => {
            events.push('change')
            changes.push(value)
          }
        },
        () =>
          unref(items).map((item) =>
            h(
              UCollapseItem,
              { key: item.value, value: item.value, title: item.title },
              () => `Content ${item.value}`
            )
          )
      )
    }
  })

  app.mount(host)

  return {
    host,
    model,
    events,
    changes,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('Collapse', () => {
  it('defaultCollapseAll defaults to false, which expands all items when no initial modelValue is provided', async () => {
    const { host, model, unmount } = mountCollapse()

    try {
      await nextTick()
      expect(model.value).toEqual(['a', 'b'])

      const activeItems = host.querySelectorAll('.u-collapse__item.is-active')
      expect(activeItems.length).toBe(2)
    } finally {
      unmount()
    }
  })

  it('defaultCollapseAll sets to true collapses all items', async () => {
    const { host, model, unmount } = mountCollapse({ defaultCollapseAll: true })

    try {
      await nextTick()
      expect(model.value).toBeUndefined()

      const activeItems = host.querySelectorAll('.u-collapse__item.is-active')
      expect(activeItems.length).toBe(0)
    } finally {
      unmount()
    }
  })

  it('defaultCollapseAll sets to empty string collapses all items', async () => {
    const { host, model, unmount } = mountCollapse({ defaultCollapseAll: '' })

    try {
      await nextTick()
      expect(model.value).toBeUndefined()

      const activeItems = host.querySelectorAll('.u-collapse__item.is-active')
      expect(activeItems.length).toBe(0)
    } finally {
      unmount()
    }
  })

  it('defaultCollapseAll sets to "true" collapses all items', async () => {
    const { host, model, unmount } = mountCollapse({ defaultCollapseAll: 'true' })

    try {
      await nextTick()
      expect(model.value).toBeUndefined()

      const activeItems = host.querySelectorAll('.u-collapse__item.is-active')
      expect(activeItems.length).toBe(0)
    } finally {
      unmount()
    }
  })

  it('respects initial modelValue even if defaultCollapseAll is false', async () => {
    const { host, model, unmount } = mountCollapse({ modelValue: ['a'] })

    try {
      await nextTick()
      expect(model.value).toEqual(['a'])

      const activeItems = host.querySelectorAll('.u-collapse__item.is-active')
      expect(activeItems.length).toBe(1)
      expect(activeItems[0]?.querySelector('.u-collapse__title')?.textContent).toBe('Title A')
    } finally {
      unmount()
    }
  })

  it('accordion mode with defaultCollapseAll=false only expands the first item', async () => {
    const { host, model, unmount } = mountCollapse({ accordion: true })

    try {
      await nextTick()
      expect(model.value).toBe('a')

      const activeItems = host.querySelectorAll('.u-collapse__item.is-active')
      expect(activeItems.length).toBe(1)
      expect(activeItems[0]?.querySelector('.u-collapse__title')?.textContent).toBe('Title A')
    } finally {
      unmount()
    }
  })

  it('toggles collapse items on header click', async () => {
    const { host, model, unmount } = mountCollapse({ defaultCollapseAll: true })

    try {
      await nextTick()
      expect(model.value).toBeUndefined()

      const headers = host.querySelectorAll('.u-collapse__header')
      expect(headers.length).toBe(2)

      ;(headers[0] as HTMLElement).click()
      await nextTick()

      expect(model.value).toEqual(['a'])
      expect(host.querySelectorAll('.u-collapse__item.is-active').length).toBe(1)

      ;(headers[1] as HTMLElement).click()
      await nextTick()

      expect(model.value).toEqual(['a', 'b'])
      expect(host.querySelectorAll('.u-collapse__item.is-active').length).toBe(2)

      ;(headers[0] as HTMLElement).click()
      await nextTick()

      expect(model.value).toEqual(['b'])
      expect(host.querySelectorAll('.u-collapse__item.is-active').length).toBe(1)
    } finally {
      unmount()
    }
  })
})

describe('Collapse shared logic', () => {
  it('空数组初值视为无有效初值，默认自动展开全部子项', async () => {
    const { host, model, unmount } = mountCollapse({ modelValue: [] })

    try {
      await nextTick()
      expect(model.value).toEqual(['a', 'b'])
      expect(host.querySelectorAll('.u-collapse__item.is-active').length).toBe(2)
    } finally {
      unmount()
    }
  })

  it('切换时先更新 v-model 再发 change，且载荷一致', async () => {
    const { host, model, events, changes, unmount } = mountCollapse({ defaultCollapseAll: true })

    try {
      await nextTick()
      events.length = 0
      changes.length = 0

      ;(host.querySelectorAll('.u-collapse__header')[0] as HTMLElement).click()
      await nextTick()

      expect(model.value).toEqual(['a'])
      expect(events).toEqual(['update', 'change'])
      expect(changes).toEqual([['a']])
    } finally {
      unmount()
    }
  })

  it('手风琴点击当前展开项折叠为空数组', async () => {
    const { host, model, changes, unmount } = mountCollapse({ accordion: true })

    try {
      await nextTick()
      expect(model.value).toBe('a')
      changes.length = 0

      ;(host.querySelectorAll('.u-collapse__header')[0] as HTMLElement).click()
      await nextTick()

      expect(model.value).toEqual([])
      expect(changes).toEqual([[]])
      expect(host.querySelectorAll('.u-collapse__item.is-active').length).toBe(0)
    } finally {
      unmount()
    }
  })

  it('动态增删子项：新注册子项自动展开，卸载后重挂不重复追加', async () => {
    const items = ref<CollapseTestItem[]>([{ value: 'a', title: 'Title A' }])
    const { host, model, unmount } = mountCollapse({}, items)

    try {
      await nextTick()
      expect(model.value).toEqual(['a'])

      items.value.push({ value: 'b', title: 'Title B' })
      await nextTick()
      expect(model.value).toEqual(['a', 'b'])

      // 卸载子项不会改动当前展开值
      items.value = items.value.filter((item) => item.value !== 'a')
      await nextTick()
      expect(model.value).toEqual(['a', 'b'])
      expect(host.querySelectorAll('.u-collapse__item.is-active').length).toBe(1)

      // 重新挂载已展开的 value 不重复追加
      items.value = [{ value: 'a', title: 'Title A' }, ...items.value]
      await nextTick()
      expect(model.value).toEqual(['a', 'b'])
      expect(host.querySelectorAll('.u-collapse__item.is-active').length).toBe(2)
    } finally {
      unmount()
    }
  })
})

function mountStandaloneItem(props: Record<string, unknown> = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const model = ref(props.modelValue ?? false)
  const onChange = vi.fn()

  const app = createApp({
    render() {
      return h(
        UCollapseItem,
        {
          ...props,
          modelValue: model.value,
          'onUpdate:modelValue': (value: boolean) => {
            model.value = value
          },
          onChange
        },
        () => 'Standalone content'
      )
    }
  })

  app.mount(host)

  return {
    host,
    model,
    onChange,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('CollapseItem standalone', () => {
  it('renders bordered card styles without UCollapse parent', async () => {
    const { host, unmount } = mountStandaloneItem({ title: 'Standalone' })

    try {
      await nextTick()
      expect(host.querySelector('.u-collapse__item')).toBeTruthy()
      expect(host.querySelector('.u-collapse__header')).toBeTruthy()
      expect(host.querySelector('.u-collapse__title')?.textContent).toBe('Standalone')
      expect(host.querySelector('.u-collapse__icon')).toBeTruthy()
    } finally {
      unmount()
    }
  })

  it('keeps the expand icon when #header slot is provided', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const app = createApp({
      render() {
        return h(
          UCollapseItem,
          { title: 'Fallback' },
          { header: () => 'Custom header', default: () => 'Body' }
        )
      }
    })
    app.mount(host)

    try {
      await nextTick()
      expect(host.querySelector('.u-collapse__title')?.textContent).toBe('Custom header')
      expect(host.querySelector('.u-collapse__icon')).toBeTruthy()

      ;(host.querySelector('.u-collapse__header') as HTMLElement).click()
      await nextTick()
      expect(host.querySelector('.u-collapse__header.is-active')).toBeTruthy()
    } finally {
      app.unmount()
      host.remove()
    }
  })

  it('defaults to collapsed when no v-model is provided', async () => {
    const { host, model, unmount } = mountStandaloneItem({ title: 'Standalone' })

    try {
      await nextTick()
      expect(model.value).toBe(false)
      expect(host.querySelector('.u-collapse__item.is-active')).toBeFalsy()
      expect(host.querySelector('.u-collapse__content-wrapper')?.getAttribute('aria-hidden')).toBe(
        'true'
      )
    } finally {
      unmount()
    }
  })

  it('respects v-model initial expanded state', async () => {
    const { host, model, unmount } = mountStandaloneItem({ title: 'Standalone', modelValue: true })

    try {
      await nextTick()
      expect(model.value).toBe(true)
      expect(host.querySelector('.u-collapse__item.is-active')).toBeTruthy()
    } finally {
      unmount()
    }
  })

  it('toggles via header click and emits update:modelValue / change', async () => {
    const { host, model, onChange, unmount } = mountStandaloneItem({ title: 'Standalone' })

    try {
      await nextTick()
      const header = host.querySelector('.u-collapse__header') as HTMLElement

      header.click()
      await nextTick()

      expect(model.value).toBe(true)
      expect(onChange).toHaveBeenCalledWith(true)
      expect(host.querySelector('.u-collapse__item.is-active')).toBeTruthy()

      header.click()
      await nextTick()

      expect(model.value).toBe(false)
      expect(onChange).toHaveBeenLastCalledWith(false)
      expect(host.querySelector('.u-collapse__item.is-active')).toBeFalsy()
    } finally {
      unmount()
    }
  })

  it('does not toggle when disabled', async () => {
    const { host, model, onChange, unmount } = mountStandaloneItem({
      title: 'Standalone',
      disabled: true
    })

    try {
      await nextTick()
      ;(host.querySelector('.u-collapse__header') as HTMLElement).click()
      await nextTick()

      expect(model.value).toBe(false)
      expect(onChange).not.toHaveBeenCalled()
    } finally {
      unmount()
    }
  })

  it('ignores v-model when nested inside UCollapse', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const standaloneModel = ref(true)
    const collapseModel = ref<string[] | undefined>()

    const app = createApp({
      render() {
        return h(
          UCollapse,
          {
            modelValue: collapseModel.value,
            defaultCollapseAll: true,
            'onUpdate:modelValue': (value: string[] | undefined) => {
              collapseModel.value = value
            }
          },
          () =>
            h(
              UCollapseItem,
              {
                value: 'a',
                title: 'Nested',
                modelValue: standaloneModel.value,
                'onUpdate:modelValue': (value: boolean) => {
                  standaloneModel.value = value
                }
              },
              () => 'Nested content'
            )
        )
      }
    })

    app.mount(host)

    try {
      await nextTick()
      expect(collapseModel.value).toBeUndefined()
      expect(standaloneModel.value).toBe(true)
      expect(host.querySelector('.u-collapse__item.is-active')).toBeFalsy()

      ;(host.querySelector('.u-collapse__header') as HTMLElement).click()
      await nextTick()

      expect(collapseModel.value).toEqual(['a'])
      expect(standaloneModel.value).toBe(true)
      expect(host.querySelector('.u-collapse__item.is-active')).toBeTruthy()
    } finally {
      app.unmount()
      host.remove()
    }
  })
})

describe('CollapseItem destroyOnCollapse', () => {
  it('keeps content mounted by default even when collapsed', async () => {
    const { host, unmount } = mountStandaloneItem({ title: 'Standalone' })

    try {
      await nextTick()
      expect(host.querySelector('.u-collapse__item.is-active')).toBeFalsy()
      expect(host.querySelector('.u-collapse__content')?.textContent).toBe('Standalone content')
    } finally {
      unmount()
    }
  })

  it('does not mount content when initially collapsed', async () => {
    const { host, unmount } = mountStandaloneItem({ title: 'Standalone', destroyOnCollapse: true })

    try {
      await nextTick()
      expect(host.querySelector('.u-collapse__item.is-active')).toBeFalsy()
      // 内容未挂载，但包装容器仍在（承载高度动画与 aria-hidden）
      expect(host.querySelector('.u-collapse__content')).toBeFalsy()
      expect(host.querySelector('.u-collapse__content-wrapper')).toBeTruthy()
    } finally {
      unmount()
    }
  })

  it('unmounts content after collapse and remounts on expand', async () => {
    const { host, model, unmount } = mountStandaloneItem({
      title: 'Standalone',
      modelValue: true,
      destroyOnCollapse: true
    })

    try {
      await nextTick()
      expect(host.querySelector('.u-collapse__content')?.textContent).toBe('Standalone content')

      const header = host.querySelector('.u-collapse__header') as HTMLElement
      header.click()
      await nextTick()

      expect(model.value).toBe(false)
      // happy-dom 无真实布局，收起动画直接落定，内容随即卸载
      await nextTick()
      expect(host.querySelector('.u-collapse__content')).toBeFalsy()

      header.click()
      await nextTick()
      await nextTick()

      expect(model.value).toBe(true)
      expect(host.querySelector('.u-collapse__content')?.textContent).toBe('Standalone content')
    } finally {
      unmount()
    }
  })
})
