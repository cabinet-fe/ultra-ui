// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, defineComponent, h, nextTick, reactive } from 'vue'

import { UAiStepGroup } from '..'
import type {
  ChatAssistantMessage,
  ChatReasoningPart,
  ChatToolCall,
  ChatToolMeta
} from '../../../chat/types'
import type { AiStepGroupProps, AiStepItem } from '../../../types'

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

function makeMsg(id = 'a1'): ChatAssistantMessage {
  return { id, role: 'assistant', parts: [], status: 'streaming' }
}

function mountStepGroup(
  props: AiStepGroupProps & Record<string, unknown>,
  slots?: Record<string, (scope: any) => any>
) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render: () => h(UAiStepGroup, props, slots) })
  app.mount(host)

  return {
    host,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('UAiStepGroup', () => {
  it('live 走马灯支持单步推进、并行多工具摘要与落定态摘要（含 error / aborted）', async () => {
    const reasoningPart = reactive<ChatReasoningPart>({
      type: 'reasoning',
      id: 'r1',
      text: '思考A\n思考B',
      streaming: true
    })
    const call1 = reactive<ChatToolCall>({
      id: 'c1',
      name: 'search',
      arguments: '{"q":"vue"}',
      status: 'running'
    })
    const call2 = reactive<ChatToolCall>({
      id: 'c2',
      name: 'bash',
      arguments: '{"command":"pnpm test"}',
      status: 'pending'
    })
    const msg = makeMsg()
    const steps = reactive<AiStepItem[]>([
      { key: 'r1', kind: 'reasoning', part: reasoningPart, message: msg },
      { key: 'c1', kind: 'tool', toolCall: call1, message: msg },
      { key: 'c2', kind: 'tool', toolCall: call2, message: msg }
    ])

    const liveState = reactive({
      live: true,
      endStatus: undefined as 'error' | 'aborted' | undefined
    })
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp({
      render: () =>
        h(UAiStepGroup, {
          steps,
          live: liveState.live,
          endStatus: liveState.endStatus,
          tools: [{ name: 'search', label: '搜索文档' }]
        })
    })
    app.mount(host)

    // 折叠头为语义 button 且有两个活跃工具时展示并行多工具摘要
    const bar = host.querySelector<HTMLButtonElement>('.u-ai-step-group__bar')!
    expect(bar.tagName).toBe('BUTTON')
    expect(bar.getAttribute('aria-expanded')).toBe('false')
    expect(host.querySelector('.u-ai-step-group__title')?.textContent?.trim()).toBe(
      '正在执行 2 个工具'
    )
    expect(host.querySelector('.u-ai-step-group__text')?.textContent).toContain('搜索文档、bash')
    expect(host.querySelector('.u-ai-step-group__count')?.textContent).toBe('3 步')

    // 当仅剩 1 个活跃工具（且思考仍在流式）时回到单步顺序展示：优先展示仍在思考的步骤
    call2.status = 'success'
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-step-group__title')?.textContent).toBe('思考中…')
    })
    expect(host.querySelector('.u-ai-step-group__text')?.textContent).toBe('思考B')

    // 思考落定，切到仍在运行中的 search 工具
    reasoningPart.streaming = false
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-step-group__title')?.textContent).toBe('搜索文档')
    })
    expect(host.querySelector('.u-ai-step-group__text')?.textContent).toBe('vue')

    // 段落落定：正常 / error / aborted
    call1.status = 'success'
    liveState.live = false
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-step-group.is-settled')).toBeTruthy()
      expect(host.querySelector('.u-ai-step-group__title')?.textContent).toBe('已完成 3 个步骤')
    })

    liveState.endStatus = 'error'
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-step-group__title')?.textContent).toBe('出错了')
    })
    expect(host.querySelector('.u-ai-step-group__icon.is-danger')).toBeTruthy()

    liveState.endStatus = 'aborted'
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-step-group__title')?.textContent).toBe('已停止')
    })

    app.unmount()
    host.remove()
  })

  it('无步骤仅包裹过程内容且已落定时显示「已完成」', () => {
    const { host, unmount } = mountStepGroup({ steps: [], live: false })
    expect(host.querySelector('.u-ai-step-group.is-settled')).toBeTruthy()
    expect(host.querySelector('.u-ai-step-group__title')?.textContent).toBe('已完成')
    unmount()
  })

  it('显式 tools 与 toolIcons 映射生效，并转发 respond 与 open-panel 事件', async () => {
    const CustomIcon = defineComponent({
      setup: () => () => h('svg', { class: 'step-custom-icon' })
    })
    const onRespond = vi.fn()
    const onOpenPanel = vi.fn()
    const tools: Record<string, ChatToolMeta> = {
      confirmTool: { name: 'confirmTool', label: '确认操作' },
      panelTool: { name: 'panelTool', label: '侧栏页面', renderTo: 'panel' }
    }
    const msg = makeMsg()
    const steps: AiStepItem[] = [
      {
        key: 's1',
        kind: 'tool',
        message: msg,
        toolCall: {
          id: 'call-confirm',
          name: 'confirmTool',
          arguments: '{}',
          status: 'awaiting-confirm'
        }
      },
      {
        key: 's2',
        kind: 'tool',
        message: msg,
        toolCall: { id: 'call-panel', name: 'panelTool', arguments: '{}', status: 'success' }
      }
    ]

    const { host, unmount } = mountStepGroup({
      steps,
      live: true,
      tools,
      toolIcons: { confirmTool: CustomIcon },
      onRespond,
      onOpenPanel
    })

    // awaiting-confirm 在 live 期自动展开
    expect(host.querySelector('.u-ai-step-group.is-expanded')).toBeTruthy()
    expect(host.querySelector('.step-custom-icon')).toBeTruthy()

    const approveBtn = [
      ...host.querySelectorAll<HTMLElement>('.u-ai-tool-call__confirm button')
    ].find((b) => b.textContent?.includes('批准'))!
    approveBtn.click()
    expect(onRespond).toHaveBeenCalledWith('call-confirm', true)

    // 展开第二个面板工具卡片查看面板入口
    const headers = host.querySelectorAll<HTMLElement>('.u-ai-tool-call .u-collapse__header')
    headers[1]!.click()
    await nextTick()
    await nextTick()
    host.querySelector<HTMLElement>('.u-ai-tool-call__panel-entry button')!.click()
    expect(onOpenPanel).toHaveBeenCalledWith('call-panel')
    unmount()
  })

  it('支持 #header、#step 与 #default 插槽自定义渲染', () => {
    const msg = makeMsg()
    const steps: AiStepItem[] = [
      {
        key: 'r1',
        kind: 'reasoning',
        part: { type: 'reasoning', id: 'r1', text: 'hi' },
        message: msg
      },
      {
        key: 't1',
        kind: 'tool',
        message: msg,
        toolCall: { id: 'c1', name: 'read', arguments: '{}', status: 'success' }
      }
    ]

    const withSlots = mountStepGroup(
      { steps, defaultExpanded: true },
      {
        header: (scope) => h('span', { class: 'custom-header' }, `hdr:${scope.steps.length}`),
        step: (scope) =>
          h('div', { class: `custom-step-${scope.index}` }, `${scope.step.kind}:${scope.step.key}`)
      }
    )
    expect(withSlots.host.querySelector('.custom-header')?.textContent).toBe('hdr:2')
    expect(withSlots.host.querySelector('.custom-step-0')?.textContent).toBe('reasoning:r1')
    expect(withSlots.host.querySelector('.custom-step-1')?.textContent).toBe('tool:t1')
    expect(withSlots.host.querySelector('.u-ai-tool-call')).toBeFalsy()
    withSlots.unmount()

    const withDefaultSlot = mountStepGroup(
      { steps, defaultExpanded: true },
      { default: (scope) => h('div', { class: 'custom-steps-all' }, `total:${scope.steps.length}`) }
    )
    expect(withDefaultSlot.host.querySelector('.custom-steps-all')?.textContent).toBe('total:2')
    withDefaultSlot.unmount()
  })
})
