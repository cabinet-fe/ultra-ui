// @vitest-environment happy-dom

import { describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, ref } from 'vue'

import UCollapseItem from '../collapse-item.vue'
import UCollapse from '../collapse.vue'

const ITEMS = [
  { value: 'a', title: 'Title A' },
  { value: 'b', title: 'Title B' }
]

function mountCollapse(props: Record<string, unknown> = {}, items = ITEMS) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const model = ref(props.modelValue)
  // update:modelValue 与 change 的先后顺序由同一数组记录
  const events: string[] = []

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
          onChange: () => {
            events.push('change')
          }
        },
        () =>
          items.map((item) =>
            h(
              UCollapseItem,
              { value: item.value, title: item.title },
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
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('Mobile Collapse', () => {
  it('使用 um- 前缀类名，未给初值时默认展开子项', async () => {
    const { host, model, unmount } = mountCollapse({}, [ITEMS[0]!])

    try {
      await nextTick()

      expect(host.querySelector('.um-collapse')).toBeTruthy()
      expect(host.querySelector('.um-collapse--default')).toBeTruthy()
      expect(host.querySelectorAll('.um-collapse__item').length).toBe(1)
      expect(model.value).toEqual(['a'])
      expect(host.querySelectorAll('.um-collapse__item.is-active').length).toBe(1)
    } finally {
      unmount()
    }
  })

  it('绑定空数组初值时默认展开全部子项', async () => {
    const { host, model, unmount } = mountCollapse({ modelValue: [] })

    try {
      await nextTick()
      expect(model.value).toEqual(['a', 'b'])
      expect(host.querySelectorAll('.um-collapse__item.is-active').length).toBe(2)
    } finally {
      unmount()
    }
  })

  it('未传 modelValue 时默认展开全部子项', async () => {
    const { host, model, unmount } = mountCollapse()

    try {
      await nextTick()
      expect(model.value).toEqual(['a', 'b'])
      expect(host.querySelectorAll('.um-collapse__item.is-active').length).toBe(2)
    } finally {
      unmount()
    }
  })

  it('defaultCollapseAll 为真时不自动展开', async () => {
    const { host, model, unmount } = mountCollapse({ defaultCollapseAll: true })

    try {
      await nextTick()

      expect(model.value).toBeUndefined()
      expect(host.querySelectorAll('.um-collapse__item.is-active').length).toBe(0)
    } finally {
      unmount()
    }
  })

  it('手风琴模式只保留一项，点击其它项后切换过去，再点当前项折叠为空数组', async () => {
    const { host, model, unmount } = mountCollapse({ accordion: true })

    try {
      await nextTick()
      expect(model.value).toBe('a')

      const headers = host.querySelectorAll('.um-collapse__header')

      ;(headers[1] as HTMLElement).click()
      await nextTick()
      expect(model.value).toBe('b')
      expect(host.querySelectorAll('.um-collapse__item.is-active').length).toBe(1)

      ;(headers[1] as HTMLElement).click()
      await nextTick()
      expect(model.value).toEqual([])
      expect(host.querySelectorAll('.um-collapse__item.is-active').length).toBe(0)
    } finally {
      unmount()
    }
  })

  it('点击子项先更新 v-model 再发 change', async () => {
    const { host, model, events, unmount } = mountCollapse({ defaultCollapseAll: true })

    try {
      await nextTick()
      expect(model.value).toBeUndefined()

      ;(host.querySelector('.um-collapse__header') as HTMLElement).click()
      await nextTick()

      expect(model.value).toEqual(['a'])
      expect(events).toEqual(['update', 'change'])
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

describe('Mobile CollapseItem standalone', () => {
  it('脱离 UCollapse 时用自己的 defineModel 切换并保留 um- 类名', async () => {
    const { host, model, onChange, unmount } = mountStandaloneItem({ title: 'Standalone' })

    try {
      await nextTick()
      expect(host.querySelector('.um-collapse__item.is-active')).toBeFalsy()
      expect(host.querySelector('.um-collapse__title')?.textContent).toBe('Standalone')

      const header = host.querySelector('.um-collapse__header') as HTMLElement
      header.click()
      await nextTick()

      expect(model.value).toBe(true)
      expect(onChange).toHaveBeenCalledWith(true)
      expect(host.querySelector('.um-collapse__item.is-active')).toBeTruthy()
    } finally {
      unmount()
    }
  })
})
