// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, defineComponent, h, nextTick, onUnmounted, ref, type PropType } from 'vue'

import { UAiSidePanel } from '..'
import type { ChatToolCall, ChatToolMeta } from '../../../chat/types'
import type { AiSidePanelExposed, AiSidePanelProps } from '../../../types'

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

function mountPanel(
  props: AiSidePanelProps & Record<string, unknown>,
  slots?: Record<string, (scope: any) => any>
) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const panelRef = ref<AiSidePanelExposed>()
  const app = createApp({ render: () => h(UAiSidePanel, { ref: panelRef, ...props }, slots) })
  app.mount(host)

  return {
    host,
    panel: panelRef,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('UAiSidePanel', () => {
  it('toolCall + tool 模式按 v3 签名调用 panelTitle(args, toolCall) 与 render({ toolCall, args, result })，兜底美化 view/result', () => {
    const CustomIcon = defineComponent({
      setup: () => () => h('svg', { class: 'panel-tool-icon' })
    })
    const PanelView = defineComponent({
      props: {
        toolCall: { type: Object as PropType<ChatToolCall>, required: true },
        args: { type: Object as PropType<Record<string, unknown> | undefined>, default: undefined },
        result: { type: null as unknown as PropType<unknown>, default: undefined }
      },
      setup: (props) => () =>
        h(
          'div',
          { class: 'panel-render-view' },
          `${String(props.args?.doc)}|${JSON.stringify(props.result)}`
        )
    })

    const m1 = mountPanel({
      toolCall: {
        id: 'c1',
        name: 'preview',
        arguments: '{"doc":"README.md"}',
        result: '{"lines":12}',
        status: 'success'
      },
      tool: {
        name: 'preview',
        panelTitle: (args, call) => `预览:${String(args?.doc)}:${call.id}`,
        icon: CustomIcon,
        render: PanelView
      }
    })
    expect(m1.host.querySelector('.u-ai-side-panel__title')?.textContent).toBe('预览:README.md:c1')
    expect(m1.host.querySelector('.panel-tool-icon')).toBeTruthy()
    expect(m1.host.querySelector('.panel-render-view')?.textContent).toBe('README.md|{"lines":12}')
    m1.unmount()

    // 无 render 兜底展示错误文本
    const m2 = mountPanel({
      toolCall: {
        id: 'c2',
        name: 'rawTool',
        arguments: '{}',
        error: 'panel error',
        status: 'error'
      }
    })
    expect(m2.host.querySelector('.u-ai-side-panel__title')?.textContent).toBe('rawTool')
    const dataBlock = m2.host.querySelector('.u-ai-side-panel__data')!
    expect(dataBlock.classList.contains('is-error')).toBe(true)
    expect(dataBlock.textContent).toBe('panel error')
    m2.unmount()

    // 兜底展示美化后的 toolCall.view
    const m3 = mountPanel({
      toolCall: {
        id: 'c3',
        name: 'viewTool',
        arguments: '{}',
        view: { title: '图表', rows: 3 },
        status: 'success'
      }
    })
    expect(m3.host.querySelector('.u-ai-side-panel__data')?.textContent).toBe(
      JSON.stringify({ title: '图表', rows: 3 }, null, 2)
    )
    m3.unmount()
  })

  it('头部按钮为语义 button，支持无 toolCall 纯插槽模式与 #header-actions', () => {
    const CustomIcon = defineComponent({ setup: () => () => h('svg', { class: 'slot-mode-icon' }) })
    const onClose = vi.fn()
    const { host, unmount } = mountPanel(
      {
        title: '自定义侧栏',
        icon: CustomIcon,
        refreshable: false,
        fullscreenable: false,
        closable: true,
        onClose
      },
      {
        'header-actions': (scope) =>
          h('button', { type: 'button', class: 'hdr-act' }, `fs:${String(scope.fullscreen)}`),
        default: (scope) => h('div', { class: 'slot-panel-body' }, `key:${scope.refreshKey}`)
      }
    )

    expect(host.querySelector('.u-ai-side-panel__title')?.textContent).toBe('自定义侧栏')
    expect(host.querySelector('.slot-mode-icon')).toBeTruthy()
    expect(host.querySelector('.u-ai-side-panel__refresh')).toBeFalsy()
    expect(host.querySelector('.u-ai-side-panel__fullscreen')).toBeFalsy()
    expect(host.querySelector('.hdr-act')?.textContent).toBe('fs:false')
    expect(host.querySelector('.slot-panel-body')?.textContent).toBe('key:0')

    const closeBtn = host.querySelector<HTMLButtonElement>('.u-ai-side-panel__close')!
    expect(closeBtn.tagName).toBe('BUTTON')
    expect(closeBtn.getAttribute('aria-label')).toBe('关闭面板')
    closeBtn.click()
    expect(onClose).toHaveBeenCalledTimes(1)
    unmount()
  })

  it('支持 v-model:fullscreen、按 Escape 退出全屏，切 toolCall.id 仅在全屏态才重置', async () => {
    const fullscreen = ref(true)
    const onUpdateFullscreen = vi.fn((val: boolean) => {
      fullscreen.value = val
    })
    const toolCall = ref<ChatToolCall>({
      id: 'c1',
      name: 'doc',
      arguments: '{}',
      status: 'success'
    })
    const host = document.createElement('div')
    document.body.appendChild(host)
    const panelRef = ref<AiSidePanelExposed>()

    const app = createApp({
      render: () =>
        h(UAiSidePanel, {
          ref: panelRef,
          toolCall: toolCall.value,
          fullscreen: fullscreen.value,
          'onUpdate:fullscreen': onUpdateFullscreen
        })
    })
    app.mount(host)

    expect(host.querySelector('.u-ai-side-panel.is-fullscreen')).toBeTruthy()
    expect(panelRef.value?.fullscreen).toBe(true)

    // 按 Escape 退出全屏
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(fullscreen.value).toBe(false)
    expect(host.querySelector('.u-ai-side-panel.is-fullscreen')).toBeFalsy()

    // 非全屏态切换 toolCall.id 不应多余 emit
    const emitCountBefore = onUpdateFullscreen.mock.calls.length
    toolCall.value = { id: 'c2', name: 'doc', arguments: '{}', status: 'success' }
    await nextTick()
    expect(onUpdateFullscreen.mock.calls.length).toBe(emitCountBefore)

    // 进入全屏后切换 toolCall.id 自动退出全屏
    fullscreen.value = true
    await nextTick()
    expect(host.querySelector('.u-ai-side-panel.is-fullscreen')).toBeTruthy()

    toolCall.value = { id: 'c3', name: 'doc', arguments: '{}', status: 'success' }
    await nextTick()
    expect(fullscreen.value).toBe(false)
    expect(host.querySelector('.u-ai-side-panel.is-fullscreen')).toBeFalsy()

    app.unmount()
    host.remove()
  })

  it('点击刷新或调用 refresh() 重建内部组件实例并触发 refresh 事件', async () => {
    let mounts = 0
    let unmounts = 0
    const StatefulBody = defineComponent({
      setup() {
        const no = ++mounts
        onUnmounted(() => {
          unmounts++
        })
        return () => h('div', { class: 'stateful-body' }, `mount:${no}`)
      }
    })
    const onRefresh = vi.fn()
    const tool: ChatToolMeta = { name: 'demo', render: StatefulBody }
    const { host, panel, unmount } = mountPanel({
      toolCall: { id: 'c1', name: 'demo', arguments: '{}', status: 'success' },
      tool,
      onRefresh
    })

    expect(mounts).toBe(1)
    expect(unmounts).toBe(0)
    expect(host.querySelector('.stateful-body')?.textContent).toBe('mount:1')

    host.querySelector<HTMLButtonElement>('.u-ai-side-panel__refresh')!.click()
    await nextTick()
    expect(onRefresh).toHaveBeenCalledTimes(1)
    expect(mounts).toBe(2)
    expect(unmounts).toBe(1)
    expect(host.querySelector('.stateful-body')?.textContent).toBe('mount:2')

    panel.value?.refresh()
    await nextTick()
    expect(onRefresh).toHaveBeenCalledTimes(2)
    expect(mounts).toBe(3)
    expect(unmounts).toBe(2)
    unmount()
  })
})
