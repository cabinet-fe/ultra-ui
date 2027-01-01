// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, ref, type Ref } from 'vue'

import { setOverlayContainer } from '../../_internal/overlay-container'
import UMultiSelect from '../multi-select.vue'

function mountMultiSelect(props: Record<string, unknown> = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  setOverlayContainer(host)

  const model = ref(props.modelValue ?? []) as Ref<any[]>
  const options = ref(props.options) as Ref<unknown>
  const events: { name: string; payload: unknown }[] = []

  const app = createApp({
    render() {
      return h(UMultiSelect, {
        ...props,
        modelValue: model.value,
        options: options.value as any,
        'onUpdate:modelValue': (value: any[]) => {
          events.push({ name: 'update:modelValue', payload: value })
          model.value = value
        },
        onChange: (value: Record<string, any>[]) => {
          events.push({ name: 'change', payload: value })
        }
      })
    }
  })

  app.mount(host)

  return {
    host,
    model,
    options,
    events,
    unmount() {
      app.unmount()
      host.remove()
      setOverlayContainer(undefined)
    }
  }
}

function triggerEl(host: HTMLElement) {
  return host.querySelector<HTMLElement>('.um-multi-select')!
}

async function openSheet(host: HTMLElement) {
  triggerEl(host).dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await nextTick()
  await nextTick()
}

function queryOptions() {
  return [...document.body.querySelectorAll<HTMLElement>('.um-multi-select__option')]
}

function queryOptionTexts() {
  return queryOptions().map((el) => el.textContent?.trim())
}

function queryTags(host: HTMLElement) {
  return [...host.querySelectorAll<HTMLElement>('.um-multi-select__tag-label')].map((el) =>
    el.textContent?.trim()
  )
}

function searchInput() {
  return document.body.querySelector<HTMLInputElement>('.um-multi-select__search-input')!
}

async function typeQuery(text: string) {
  const input = searchInput()
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
}

async function clickOption(text: string) {
  const option = queryOptions().find((el) => el.textContent?.trim() === text)
  expect(option, `未找到选项：${text}`).toBeTruthy()
  option!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await nextTick()
}

async function clickButton(selector: string) {
  const button = document.body.querySelector<HTMLElement>(selector)!
  expect(button, `未找到按钮：${selector}`).toBeTruthy()
  button.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await nextTick()
}

async function flushTimers(ms = 0) {
  await vi.advanceTimersByTimeAsync(ms)
  await nextTick()
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Mobile MultiSelect', () => {
  it('面板内勾选先暂存，确认后才写回 model 并通知 change', async () => {
    const { host, model, events, unmount } = mountMultiSelect({
      options: [
        { label: '北京', value: 'beijing' },
        { label: '上海', value: 'shanghai' }
      ]
    })

    try {
      await openSheet(host)
      expect(queryOptionTexts()).toEqual(['北京', '上海'])

      await clickOption('北京')
      // 暂存阶段：model 不变，仅面板内计数与勾选态变化
      expect(model.value).toEqual([])
      expect(events).toEqual([])
      expect(document.body.querySelector('.um-multi-select__count')!.textContent).toContain(
        '已选 1/2'
      )
      expect(queryOptions()[0]!.getAttribute('aria-selected')).toBe('true')

      await clickButton('.um-multi-select__confirm')
      expect(model.value).toEqual(['beijing'])
      expect(events.map((e) => e.name)).toEqual(['update:modelValue', 'change'])
      expect(events[0]!.payload).toEqual(['beijing'])
      expect(events[1]!.payload).toEqual([{ label: '北京', value: 'beijing' }])
      expect(queryTags(host)).toEqual(['北京'])
    } finally {
      unmount()
    }
  })

  it('取消丢弃暂存，不写回 model；重开时从 model 重新暂存', async () => {
    const { host, model, events, unmount } = mountMultiSelect({
      modelValue: ['beijing'],
      options: [
        { label: '北京', value: 'beijing' },
        { label: '上海', value: 'shanghai' }
      ]
    })

    try {
      await openSheet(host)
      await clickOption('上海')
      expect(document.body.querySelector('.um-multi-select__count')!.textContent).toContain(
        '已选 2/2'
      )

      await clickButton('.um-multi-select__cancel')
      await flushTimers(200)
      expect(model.value).toEqual(['beijing'])
      expect(events).toEqual([])

      await openSheet(host)
      expect(queryOptions().map((el) => el.getAttribute('aria-selected'))).toEqual([
        'true',
        'false'
      ])
      expect(document.body.querySelector('.um-multi-select__count')!.textContent).toContain(
        '已选 1/2'
      )
    } finally {
      unmount()
    }
  })

  it('勾选临时项立即转正并暂存，确认后写回；移除标签时清掉创建项', async () => {
    const { host, model, events, unmount } = mountMultiSelect({
      filterable: true,
      creatable: true,
      options: [
        { label: '北京', value: 'beijing' },
        { label: '上海', value: 'shanghai' }
      ]
    })

    try {
      await openSheet(host)
      await typeQuery('新A')
      await flushTimers(200)
      expect(queryOptionTexts()).toEqual(['新A'])

      await clickOption('新A')
      // 创建项立即转正并加入暂存，但 model 仍待确认才写回
      expect(model.value).toEqual([])
      expect(queryOptionTexts()).toEqual(['新A', '北京', '上海'])
      expect(queryOptions()[0]!.textContent?.trim()).toBe('新A')
      expect(document.body.querySelector('.um-multi-select__count')!.textContent).toContain(
        '已选 1/3'
      )

      await clickButton('.um-multi-select__confirm')
      expect(model.value).toEqual(['新A'])
      expect(events.at(-2)).toEqual({ name: 'update:modelValue', payload: ['新A'] })
      expect(events.at(-1)).toEqual({ name: 'change', payload: [{ label: '新A', value: '新A' }] })
      expect(queryTags(host)).toEqual(['新A'])

      // 移除标签立即生效并移除对应创建项
      const close = host.querySelector<HTMLElement>('.um-multi-select__tag-close')!
      close.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await nextTick()
      expect(model.value).toEqual([])
      expect(events.at(-1)).toEqual({ name: 'change', payload: [] })
      expect(queryTags(host)).toEqual([])

      await flushTimers(200)
      await openSheet(host)
      expect(queryOptionTexts()).toEqual(['北京', '上海'])
    } finally {
      unmount()
    }
  })

  it('搜索框回车创建选项：加入暂存，确认后写回', async () => {
    const { host, model, unmount } = mountMultiSelect({
      filterable: true,
      creatable: true,
      options: [{ label: '北京', value: 'beijing' }]
    })

    try {
      await openSheet(host)
      await typeQuery('新B')
      const input = searchInput()
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      await nextTick()

      expect(model.value).toEqual([])
      expect(queryOptionTexts()).toEqual(['新B', '北京'])

      await clickButton('.um-multi-select__confirm')
      expect(model.value).toEqual(['新B'])
      expect(queryTags(host)).toEqual(['新B'])
    } finally {
      unmount()
    }
  })

  it('远程 options 为纯 trailing：首次空查询延迟 200ms，展示 loading 后渲染结果', async () => {
    const calls: string[] = []
    const pending: ((options: Record<string, any>[]) => void)[] = []
    const { host, unmount } = mountMultiSelect({
      options: (qs: string) => {
        calls.push(qs)
        return new Promise((resolve) => {
          pending.push(resolve)
        })
      }
    })

    try {
      expect(calls).toEqual([])
      await flushTimers(200)
      expect(calls).toEqual([''])

      await openSheet(host)
      expect(document.body.querySelector('.um-multi-select__loading')?.textContent?.trim()).toBe(
        '加载中...'
      )

      pending[0]!([{ label: '远程A', value: 'a' }])
      await flushTimers(0)
      expect(document.body.querySelector('.um-multi-select__loading')).toBeFalsy()
      expect(queryOptionTexts()).toEqual(['远程A'])
    } finally {
      unmount()
    }
  })
})
