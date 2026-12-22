// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, defineComponent, h, nextTick, ref } from 'vue'

import { UAiContextPicker } from '..'
import type {
  AiContextPickerExposed,
  AiContextPickerItem,
  AiContextPickerProps
} from '../../../types'

let warnSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  const injectionWarnings = warnSpy.mock.calls.filter((args) =>
    args.some(
      (arg) => typeof arg === 'string' && (arg.includes('injection') || arg.includes('AiChatDIKey'))
    )
  )
  expect(injectionWarnings).toEqual([])
  warnSpy.mockRestore()
})

function mountPicker(
  props: AiContextPickerProps & Record<string, unknown> = {},
  slots?: Record<string, (scope: any) => any>
) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const pickerRef = ref<AiContextPickerExposed>()

  const app = createApp({
    render() {
      return h(UAiContextPicker, { ref: pickerRef, ...props }, slots)
    }
  })
  app.mount(host)

  return {
    host,
    picker: pickerRef,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('UAiContextPicker', () => {
  it('无 DI 独立挂载无 Vue warning，点击触发器展开带 menu/menuitem ARIA 的面板', async () => {
    const { host, unmount } = mountPicker({ uploadLabel: '选择文件' })
    const trigger = host.querySelector<HTMLElement>('.u-ai-context-picker__trigger')!
    expect(trigger).toBeTruthy()
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')

    trigger.click()
    await vi.waitFor(() => {
      expect(document.body.querySelector('.u-ai-context-picker__panel')).toBeTruthy()
    })

    const panel = document.body.querySelector('.u-ai-context-picker__panel')!
    expect(panel.querySelector('[role="menu"]')).toBeTruthy()
    expect(panel.querySelector('[role="menuitem"]')).toBeTruthy()
    expect(panel.textContent).toContain('选择文件')
    expect(panel.querySelector('.u-file-picker input[type="file"]')).toBeTruthy()

    const vueWarnings = warnSpy.mock.calls.filter((args) =>
      args.some((arg) => typeof arg === 'string' && arg.includes('[Vue warn]'))
    )
    expect(vueWarnings).toEqual([])
    unmount()
  })

  it('作为纯拾取组件，选择文件仅派发 pick-files(files)', async () => {
    const onPickFiles = vi.fn()
    const { host, unmount } = mountPicker({ onPickFiles })

    host.querySelector<HTMLElement>('.u-ai-context-picker__trigger')!.click()
    await vi.waitFor(() => {
      expect(document.body.querySelector('.u-ai-context-picker__panel')).toBeTruthy()
    })

    const input = document.body.querySelector<HTMLInputElement>(
      '.u-ai-context-picker__panel .u-file-picker input[type="file"]'
    )!
    const okFile = new File(['hello'], 'ok.txt', { type: 'text/plain' })
    const secondFile = new File(['world'], 'second.txt', { type: 'text/plain' })

    Object.defineProperty(input, 'files', { value: [okFile, secondFile], configurable: true })
    input.dispatchEvent(new Event('change', { bubbles: true }))

    expect(onPickFiles).toHaveBeenCalledTimes(1)
    expect(onPickFiles).toHaveBeenCalledWith([okFile, secondFile])
    unmount()
  })

  it('支持自定义 items、禁用项拦截、select 事件与键盘导航', async () => {
    const CustomIcon = defineComponent({
      setup: () => () => h('svg', { class: 'custom-ctx-icon' })
    })
    const items: AiContextPickerItem[] = [
      { key: 'doc', label: '知识库', description: '关联团队文档', icon: CustomIcon },
      { key: 'locked', label: '受限资源', disabled: true },
      { key: 'code', label: '代码仓' }
    ]
    const onSelect = vi.fn()
    const { host, unmount } = mountPicker({ upload: false, items, onSelect })

    const trigger = host.querySelector<HTMLElement>('.u-ai-context-picker__trigger')!
    trigger.click()
    await vi.waitFor(() => {
      expect(document.body.querySelector('.u-ai-context-picker__panel')).toBeTruthy()
    })

    const panel = document.body.querySelector('.u-ai-context-picker__panel')!
    const menu = panel.querySelector<HTMLElement>('[role="menu"]')!
    expect(panel.querySelector('.u-file-picker')).toBeFalsy()
    expect(panel.querySelector('.custom-ctx-icon')).toBeTruthy()
    expect(panel.querySelector('.u-ai-context-picker__option-desc')?.textContent).toBe(
      '关联团队文档'
    )

    const options = [...panel.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    expect(options[1]?.classList.contains('is-disabled')).toBe(true)

    // 点击禁用项不触发 select 且面板保持打开
    options[1]!.click()
    await nextTick()
    expect(onSelect).not.toHaveBeenCalled()
    expect(document.body.querySelector('.u-ai-context-picker__panel')).toBeTruthy()

    // 键盘 ArrowDown 跳过禁用项高亮第 3 项，Enter 触发 select
    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await nextTick()
    expect(options[2]?.classList.contains('is-highlighted')).toBe(true)

    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await nextTick()
    expect(onSelect).toHaveBeenCalledWith(items[2])
    unmount()
  })

  it('支持 #trigger、#prepend、#default 插槽与 close() expose', async () => {
    const { host, picker, unmount } = mountPicker(
      { upload: false },
      {
        trigger: () => h('button', { type: 'button', class: 'my-trigger' }, '自定义按钮'),
        prepend: (scope) =>
          h('button', { type: 'button', class: 'slot-prepend', onClick: scope.close }, '前置项'),
        default: (scope) =>
          h('button', { type: 'button', class: 'slot-default', onClick: scope.close }, '后置项')
      }
    )

    expect(host.querySelector('.u-ai-context-picker__trigger')).toBeFalsy()
    const myTrigger = host.querySelector<HTMLElement>('.my-trigger')!
    expect(myTrigger).toBeTruthy()

    myTrigger.click()
    await vi.waitFor(() => {
      expect(document.body.querySelector('.slot-prepend')).toBeTruthy()
      expect(document.body.querySelector('.slot-default')).toBeTruthy()
    })

    picker.value?.close()
    await vi.waitFor(() => {
      expect(document.body.querySelector('.slot-prepend')).toBeFalsy()
    })
    unmount()
  })
})
