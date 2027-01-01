// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, ref, type Ref } from 'vue'

import { setOverlayContainer } from '../../_internal/overlay-container'
import USelect from '../select.vue'

function mountSelect(props: Record<string, unknown> = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  setOverlayContainer(host)

  const model = ref(props.modelValue)
  const options = ref(props.options) as Ref<unknown>
  const events: { name: string; payload: unknown }[] = []

  const app = createApp({
    render() {
      return h(USelect, {
        ...props,
        modelValue: model.value,
        options: options.value as any,
        'onUpdate:modelValue': (value: unknown) => {
          events.push({ name: 'update:modelValue', payload: value })
          model.value = value
        },
        'onUpdate:text': (text?: string) => {
          events.push({ name: 'update:text', payload: text })
        },
        onChange: (option?: Record<string, any>) => {
          events.push({ name: 'change', payload: option })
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
  return host.querySelector<HTMLElement>('.um-select')!
}

async function openSheet(host: HTMLElement) {
  triggerEl(host).dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await nextTick()
  await nextTick()
}

function queryOptions() {
  return [...document.body.querySelectorAll<HTMLElement>('.um-select__option')]
}

function queryOptionTexts() {
  return queryOptions().map((el) => el.textContent?.trim())
}

function searchInput() {
  return document.body.querySelector<HTMLInputElement>('.um-select__search-input')!
}

async function typeQuery(host: HTMLElement, text: string) {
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

describe('Mobile Select', () => {
  it('打开面板选择选项后回写值与文案', async () => {
    const { host, model, events, unmount } = mountSelect({
      options: [
        { label: '北京', value: 'beijing' },
        { label: '上海', value: 'shanghai' }
      ]
    })

    try {
      await openSheet(host)
      expect(queryOptionTexts()).toEqual(['北京', '上海'])

      await clickOption('上海')

      expect(model.value).toBe('shanghai')
      expect(events.map((e) => e.name)).toEqual(['update:modelValue', 'update:text', 'change'])
      expect(events[0]!.payload).toBe('shanghai')
      expect(events[1]!.payload).toBe('上海')
      expect(events[2]!.payload).toEqual({ label: '上海', value: 'shanghai' })
      expect(triggerEl(host).querySelector('.um-select__value')!.textContent?.trim()).toBe('上海')
    } finally {
      unmount()
    }
  })

  it('远程 options 为纯 trailing：首次空查询与输入都延迟 200ms，并维护 loading', async () => {
    const calls: string[] = []
    const pending: ((options: Record<string, any>[]) => void)[] = []
    const { host, unmount } = mountSelect({
      options: (qs: string) => {
        calls.push(qs)
        return new Promise((resolve) => {
          pending.push(resolve)
        })
      }
    })

    try {
      // 纯 trailing：挂载后不立即请求
      expect(calls).toEqual([])
      await vi.advanceTimersByTimeAsync(199)
      expect(calls).toEqual([])
      await flushTimers(1)
      expect(calls).toEqual([''])

      await openSheet(host)
      expect(document.body.querySelector('.um-select__loading')?.textContent?.trim()).toBe(
        '加载中...'
      )

      pending[0]!([{ label: '远程A', value: 'a' }])
      await flushTimers(0)
      expect(document.body.querySelector('.um-select__loading')).toBeFalsy()
      expect(queryOptionTexts()).toEqual(['远程A'])

      await typeQuery(host, '上海')
      await vi.advanceTimersByTimeAsync(199)
      expect(calls).toEqual([''])
      await flushTimers(1)
      expect(calls).toEqual(['', '上海'])

      pending[1]!([{ label: '上海', value: 'shanghai' }])
      await flushTimers(0)
      expect(queryOptionTexts()).toEqual(['上海'])
    } finally {
      unmount()
    }
  })

  it('丢弃乱序返回的过期远程响应，loading 只在最新请求收尾', async () => {
    const pending: ((options: Record<string, any>[]) => void)[] = []
    const { host, unmount } = mountSelect({
      options: () =>
        new Promise((resolve) => {
          pending.push(resolve)
        })
    })

    try {
      await flushTimers(200)
      await openSheet(host)
      expect(pending).toHaveLength(1)

      await typeQuery(host, '北')
      await flushTimers(200)
      expect(pending).toHaveLength(2)

      // 新查询先返回：生效并结束 loading
      pending[1]!([{ label: '北京', value: 'beijing' }])
      await flushTimers(0)
      expect(queryOptionTexts()).toEqual(['北京'])
      expect(document.body.querySelector('.um-select__loading')).toBeFalsy()

      // 旧查询后返回：丢弃，不覆盖结果也不影响 loading
      pending[0]!([{ label: '旧数据', value: 'old' }])
      await flushTimers(0)
      expect(queryOptionTexts()).toEqual(['北京'])
      expect(document.body.querySelector('.um-select__loading')).toBeFalsy()
    } finally {
      unmount()
    }
  })

  it('创建临时项：选中后转正，重开面板仍保留，清除时一并清理', async () => {
    const { host, model, events, unmount } = mountSelect({
      filterable: true,
      creatable: true,
      options: [
        { label: '北京', value: 'beijing' },
        { label: '上海', value: 'shanghai' }
      ]
    })

    try {
      await openSheet(host)
      await typeQuery(host, '新A')
      // 纯 trailing：输入后需等 200ms 才出现临时项
      expect(queryOptionTexts()).toEqual(['北京', '上海'])
      await flushTimers(200)
      expect(queryOptionTexts()).toEqual(['新A'])

      await clickOption('新A')
      expect(model.value).toBe('新A')
      expect(triggerEl(host).querySelector('.um-select__value')!.textContent?.trim()).toBe('新A')

      // 面板关闭后转正：重开时创建项在完整列表首位
      await flushTimers(200)
      await openSheet(host)
      expect(queryOptionTexts()).toEqual(['新A', '北京', '上海'])

      const clear = triggerEl(host).querySelector<HTMLElement>('.um-select__clear')!
      clear.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await nextTick()

      expect(model.value).toBeUndefined()
      expect(events.at(-1)).toEqual({ name: 'change', payload: undefined })

      await flushTimers(200)
      await openSheet(host)
      expect(queryOptionTexts()).toEqual(['北京', '上海'])
    } finally {
      unmount()
    }
  })
})
