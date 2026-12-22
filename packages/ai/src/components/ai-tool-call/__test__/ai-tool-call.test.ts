// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, defineComponent, h, nextTick, provide, reactive, type PropType } from 'vue'

import { UAiToolCall } from '..'
import type { ChatToolCall, ChatToolMeta } from '../../../chat/types'
import type { AiToolCallProps } from '../../../types'
import { AiChatDIKey } from '../../_shared/di'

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

function mountToolCall(
  props: AiToolCallProps & Record<string, unknown>,
  slots?: Record<string, (scope: any) => any>,
  diSlots?: Record<string, (scope: any) => any>
) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({
    setup() {
      if (diSlots) {
        provide(AiChatDIKey, { slots: diSlots })
      }
      return () => h(UAiToolCall, props, slots)
    }
  })
  app.mount(host)

  return {
    host,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('UAiToolCall', () => {
  it('无 DI 下传入 tool 与 toolIcons 正确解析标题、图标、耗时与美化后的通用数据块', async () => {
    const OverrideIcon = defineComponent({
      setup: () => () => h('svg', { class: 'icon-override' })
    })
    const MetaIcon = defineComponent({ setup: () => () => h('svg', { class: 'icon-meta' }) })

    // 1. 仅 toolIcons 覆写 + 通用 <pre> 展示美化缩进的参数 / 结果 / view + 耗时
    const m1 = mountToolCall({
      toolCall: {
        id: 't1',
        name: 'custom_exec',
        arguments: '{"cmd":"ls","cwd":"/app"}',
        result: '{"files":["a.ts"]}',
        view: { kind: 'text', text: 'view-output' },
        durationMs: 2400,
        status: 'success'
      },
      toolIcons: { custom_exec: OverrideIcon },
      defaultExpanded: true
    })
    expect(m1.host.querySelector('.icon-override')).toBeTruthy()
    expect(m1.host.querySelector('.u-ai-tool-call__name')?.textContent).toBe('custom_exec')
    expect(m1.host.querySelector('.u-ai-tool-call__summary')?.textContent).toBe('ls')
    expect(m1.host.querySelector('.u-ai-tool-call__duration')?.textContent?.trim()).toBe('2s')
    expect(m1.host.querySelector('.u-ai-tool-call.is-active')).toBeTruthy()

    const blocks = [...m1.host.querySelectorAll('.u-ai-tool-call__data')].map(
      (el) => el.textContent
    )
    expect(blocks).toEqual([
      JSON.stringify({ cmd: 'ls', cwd: '/app' }, null, 2),
      JSON.stringify({ files: ['a.ts'] }, null, 2),
      JSON.stringify({ kind: 'text', text: 'view-output' }, null, 2)
    ])
    m1.unmount()

    // 2. tool.icon 优先于 toolIcons，且单标量参数已在头部摘要覆盖时省略参数块
    const call = reactive<ChatToolCall>({
      id: 't2',
      name: 'custom_exec',
      arguments: '{"cmd":"pwd"}',
      error: 'permission denied',
      status: 'error'
    })
    const m2 = mountToolCall({
      toolCall: call,
      tool: { name: 'custom_exec', label: '执行命令', icon: MetaIcon },
      toolIcons: { custom_exec: OverrideIcon },
      defaultExpanded: false
    })
    expect(m2.host.querySelector('.icon-meta')).toBeTruthy()
    expect(m2.host.querySelector('.icon-override')).toBeFalsy()
    expect(m2.host.querySelector('.u-ai-tool-call__name')?.textContent).toBe('执行命令')
    expect(m2.host.querySelector('.u-ai-tool-call.is-active')).toBeFalsy()

    m2.host.querySelector<HTMLElement>('.u-collapse__header')!.click()
    await nextTick()
    await nextTick()
    const errorBlocks = m2.host.querySelectorAll('.u-ai-tool-call__data')
    expect(errorBlocks).toHaveLength(1)
    expect(errorBlocks[0]?.classList.contains('is-error')).toBe(true)
    expect(errorBlocks[0]?.textContent).toBe('permission denied')
    m2.unmount()
  })

  it('无 body 时标记 is-empty-body 并禁止展开', async () => {
    const { host, unmount } = mountToolCall({
      toolCall: { id: 't-empty', name: 'ping', arguments: '{}', status: 'success' }
    })
    expect(host.querySelector('.u-ai-tool-call.is-empty-body')).toBeTruthy()
    expect(host.querySelector('.u-ai-tool-call.is-active')).toBeFalsy()

    host.querySelector<HTMLElement>('.u-collapse__header')!.click()
    await nextTick()
    expect(host.querySelector('.u-ai-tool-call.is-active')).toBeFalsy()
    unmount()
  })

  it('自定义 render 与 tool-<name> 插槽在全状态优先渲染（不闪原始 JSON），落定后默认保持展开', async () => {
    const CustomRender = defineComponent({
      props: {
        toolCall: { type: Object as PropType<ChatToolCall>, required: true },
        args: { type: Object as PropType<Record<string, unknown> | undefined>, default: undefined },
        result: { type: null as unknown as PropType<unknown>, default: undefined }
      },
      setup: (props) => () =>
        h(
          'div',
          { class: 'tool-meta-render' },
          `${props.toolCall.status}:${String(props.args?.q ?? '')}:${JSON.stringify(props.result ?? null)}`
        )
    })

    const call = reactive<ChatToolCall>({
      id: 't-render',
      name: 'search',
      arguments: '{"q":"vue"}',
      status: 'streaming'
    })
    const m1 = mountToolCall({ toolCall: call, tool: { name: 'search', render: CustomRender } })

    expect(m1.host.querySelector('.u-ai-tool-call__name')?.classList.contains('u-shine')).toBe(true)
    expect(m1.host.querySelector('.u-ai-tool-call.is-active')).toBeTruthy()
    expect(m1.host.querySelector('.tool-meta-render')?.textContent).toBe('streaming:vue:null')
    expect(m1.host.querySelector('.u-ai-tool-call__data')).toBeFalsy()

    // 落定后有自定义 render 默认保持展开（autoCollapse === false）
    call.result = '{"hits":3}'
    call.status = 'success'
    await nextTick()
    expect(m1.host.querySelector('.u-ai-tool-call.is-active')).toBeTruthy()
    expect(m1.host.querySelector('.tool-meta-render')?.textContent).toBe('success:vue:{"hits":3}')
    m1.unmount()

    // tool-<name> 动态插槽在 running 态也直接渲染并收到强类型 args，不暴露原始 JSON
    const m2 = mountToolCall(
      {
        toolCall: {
          id: 't-slot',
          name: 'weather',
          arguments: '{"city":"上海","unit":"C"}',
          status: 'running'
        }
      },
      undefined,
      {
        'tool-weather': (scope: any) =>
          h('div', { class: 'di-slot-body' }, `${scope.toolCall.status}:${scope.args?.city}`)
      }
    )
    expect(m2.host.querySelector('.di-slot-body')?.textContent).toBe('running:上海')
    expect(m2.host.querySelector('.u-ai-tool-call__data')).toBeFalsy()
    m2.unmount()
  })

  it('支持 #header-extra 与 #default 插槽', () => {
    const { host, unmount } = mountToolCall(
      { toolCall: { id: 't1', name: 'search', arguments: '{"q":"a"}', status: 'running' } },
      {
        'header-extra': (scope) => h('span', { class: 'extra-badge' }, scope.toolCall.status),
        default: (scope) =>
          h('div', { class: 'slot-body' }, `custom:${scope.toolCall.id}:${scope.args?.q}`)
      }
    )

    expect(host.querySelector('.extra-badge')?.textContent).toBe('running')
    expect(host.querySelector('.u-ai-tool-call.is-active')).toBeTruthy()
    expect(host.querySelector('.slot-body')?.textContent).toBe('custom:t1:a')
    unmount()
  })

  it('awaiting-confirm 使用国际化文案并触发 respond(approved) 且不误触折叠', () => {
    const onRespond = vi.fn()
    const { host, unmount } = mountToolCall({
      toolCall: {
        id: 't1',
        name: 'bash',
        arguments: '{"command":"rm -rf /tmp/x"}',
        status: 'awaiting-confirm'
      },
      onRespond
    })

    const confirmBtns = [...host.querySelectorAll<HTMLElement>('.u-ai-tool-call__confirm button')]
    expect(confirmBtns).toHaveLength(2)
    expect(confirmBtns[0]!.textContent?.trim()).toBe('批准')
    expect(confirmBtns[1]!.textContent?.trim()).toBe('拒绝')
    confirmBtns[0]!.click()
    expect(onRespond).toHaveBeenCalledWith(true)
    confirmBtns[1]!.click()
    expect(onRespond).toHaveBeenCalledWith(false)
    expect(host.querySelector('.u-ai-tool-call.is-active')).toBeFalsy()
    unmount()
  })

  it('renderTo: panel 时默认落定折叠，展开后展示查看面板入口并触发 open-panel', () => {
    const onOpenPanel = vi.fn()
    const tool: ChatToolMeta = { name: 'openPage', label: '页面预览', renderTo: 'panel' }

    const collapsed = mountToolCall({
      toolCall: { id: 'panel-0', name: 'openPage', arguments: '{}', status: 'success' },
      tool
    })
    expect(collapsed.host.querySelector('.u-ai-tool-call.is-active')).toBeFalsy()
    collapsed.unmount()

    const { host, unmount } = mountToolCall({
      toolCall: { id: 'panel-1', name: 'openPage', arguments: '{}', status: 'success' },
      tool,
      defaultExpanded: true,
      onOpenPanel
    })

    const btn = host.querySelector<HTMLElement>('.u-ai-tool-call__panel-entry button')!
    expect(btn.textContent?.trim()).toContain('查看面板')
    btn.click()
    expect(onOpenPanel).toHaveBeenCalledWith('panel-1')
    unmount()
  })
})
