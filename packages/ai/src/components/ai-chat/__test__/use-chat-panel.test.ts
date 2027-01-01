import { describe, expect, it } from 'vite-plus/test'
import { effectScope, nextTick, reactive, ref } from 'vue'

import { CALL_TOOL_NAME } from '../../../chat/deferred-tools'
import {
  defineToolMeta,
  type ChatAssistantMessage,
  type ChatMessage,
  type ChatToolCall,
  type ChatToolCallStatus,
  type ChatToolMeta
} from '../../../chat/types'
import type { AiChatPanelPolicy } from '../../../types'
import { useChatPanel } from '../use-chat-panel'

function makeToolCall(
  id: string,
  name: string,
  opts: {
    args?: Record<string, unknown> | string
    result?: unknown
    status?: ChatToolCallStatus
  } = {}
): ChatToolCall {
  return reactive({
    id,
    name,
    arguments: typeof opts.args === 'string' ? opts.args : JSON.stringify(opts.args ?? {}),
    status: opts.status ?? 'pending',
    ...(opts.result !== undefined
      ? { result: typeof opts.result === 'string' ? opts.result : JSON.stringify(opts.result) }
      : {})
  })
}

function makeAssistant(
  id: string,
  calls: ChatToolCall[],
  status: ChatAssistantMessage['status'] = 'streaming'
): ChatAssistantMessage {
  return {
    id,
    role: 'assistant',
    status,
    parts: calls.map((toolCall) => ({ type: 'tool', id: `part-${toolCall.id}`, toolCall }))
  }
}

function setupPanel(
  initialMessages: ChatMessage[],
  toolMap: Record<string, ChatToolMeta>,
  policy?: AiChatPanelPolicy
) {
  const scope = effectScope()
  const messages = ref<ChatMessage[]>(initialMessages)
  const panel = scope.run(() =>
    useChatPanel({ messages, toolMap: () => toolMap, panelPolicy: () => policy })
  )!
  return { messages, panel, stop: () => scope.stop() }
}

describe('useChatPanel', () => {
  it('默认策略：仅 success 时自动打开、按 call 建标签、单轮最多自动聚焦 1 次', async () => {
    const toolMap = {
      preview: defineToolMeta<{ file: string }>({
        name: 'preview',
        label: '预览',
        renderTo: 'panel',
        panelTitle: (args) => args?.file ?? '预览'
      })
    }

    const { messages, panel, stop } = setupPanel([], toolMap)
    const c1 = makeToolCall('c1', 'preview', { args: { file: 'a.ts' }, status: 'streaming' })
    const c2 = makeToolCall('c2', 'preview', { args: { file: 'b.ts' }, status: 'pending' })
    messages.value = [makeAssistant('a1', [c1, c2], 'streaming')]
    await nextTick()

    // 默认 defaultAutoOpen: 'success'，streaming / pending 不弹窗
    expect(panel.panelOpen.value).toBe(false)
    expect(panel.panelTabs.value).toEqual([])

    // c1 完成自动打开并聚焦；c2 随后完成仅在后台建 tab，不抢焦点
    c1.status = 'success'
    await nextTick()
    expect(panel.activeTabKey.value).toBe('c1')
    expect(panel.activePanelCallId.value).toBe('c1')

    c2.status = 'success'
    await nextTick()
    expect(panel.panelTabs.value.map((t) => t.key)).toEqual(['c1', 'c2'])
    expect(panel.activeTabKey.value).toBe('c1')

    // 新一轮助手消息重置单轮聚焦配额
    const c3 = makeToolCall('c3', 'preview', { args: { file: 'c.ts' }, status: 'pending' })
    messages.value = [...messages.value, makeAssistant('a2', [c3], 'streaming')]
    await nextTick()
    c3.status = 'success'
    await nextTick()
    expect(panel.activeTabKey.value).toBe('c3')

    stop()
  })

  it('panelKey 支持跨工具复用、按 result 生成 key、以及点击旧卡片切回快照', async () => {
    const ddlKey = (
      args: { ds?: string; table?: string } | undefined,
      _call: ChatToolCall,
      result: { ds?: string; table?: string } | undefined
    ) => {
      const ds = result?.ds ?? args?.ds
      const table = result?.table ?? args?.table
      return ds && table ? `ddl:${ds}:${table}` : undefined
    }

    const toolMap = {
      planDdl: defineToolMeta<{ ds?: string; table?: string }, { ds?: string; table?: string }>({
        name: 'planDdl',
        label: 'DDL 方案',
        renderTo: 'panel',
        panelKey: ddlKey,
        panelTitle: (args, _call, result) => `方案:${result?.table ?? args?.table ?? ''}`
      }),
      execDdl: defineToolMeta<{ ds?: string; table?: string }, { ds?: string; table?: string }>({
        name: 'execDdl',
        label: 'DDL 执行',
        renderTo: 'panel',
        panelKey: ddlKey,
        panelTitle: (args, _call, result) => `执行:${result?.table ?? args?.table ?? ''}`
      })
    }

    const { messages, panel, stop } = setupPanel([], toolMap)
    const c1 = makeToolCall('c1', 'planDdl', { args: { ds: 'db1' }, status: 'pending' })
    messages.value = [makeAssistant('a1', [c1], 'streaming')]
    await nextTick()

    c1.result = JSON.stringify({ ds: 'db1', table: 'orders' })
    c1.status = 'success'
    await nextTick()
    expect(panel.panelTabs.value.map((t) => [t.key, t.label])).toEqual([
      ['ddl:db1:orders', '方案:orders']
    ])

    const c2 = makeToolCall('c2', 'execDdl', {
      args: { ds: 'db1', table: 'orders' },
      status: 'pending'
    })
    messages.value = [...messages.value, makeAssistant('a2', [c2], 'streaming')]
    await nextTick()
    c2.status = 'success'
    await nextTick()

    // 复用同一语义 tab，标题和绑定调用原地切换到 c2
    expect(panel.panelTabs.value.map((t) => [t.key, t.label])).toEqual([
      ['ddl:db1:orders', '执行:orders']
    ])
    expect(panel.activePanelCallId.value).toBe('c2')

    // 点击聊天记录里旧卡片 c1：复用 tab 切回 c1 快照
    panel.openPanel('c1')
    expect(panel.activeTabKey.value).toBe('ddl:db1:orders')
    expect(panel.activePanelCallId.value).toBe('c1')
    expect(panel.panelTabs.value[0]?.label).toBe('方案:orders')

    stop()
  })

  it('panelAutoOpen 支持 call 立即打开与 manual 仅手动开/已开时原地刷新', async () => {
    const toolMap = {
      liveDoc: defineToolMeta({ name: 'liveDoc', renderTo: 'panel', panelAutoOpen: 'call' }),
      tableInspect: defineToolMeta<{ ds: string }>({
        name: 'tableInspect',
        renderTo: 'panel',
        panelKey: (args) => (args?.ds ? `tables:${args.ds}` : undefined),
        panelAutoOpen: 'manual',
        panelTitle: (args, _call, result) =>
          `${args?.ds ?? ''}:${(result as { rev?: number } | undefined)?.rev ?? 0}`
      })
    }

    const { messages, panel, stop } = setupPanel([], toolMap)
    const liveCall = makeToolCall('l1', 'liveDoc', { status: 'streaming' })
    const inspect1 = makeToolCall('i1', 'tableInspect', {
      args: { ds: 'main' },
      result: { rev: 1 },
      status: 'pending'
    })
    messages.value = [makeAssistant('a1', [liveCall, inspect1], 'streaming')]
    await nextTick()

    // call 立即打开
    expect(panel.activeTabKey.value).toBe('l1')

    // manual 完成后不自动弹新 tab
    inspect1.status = 'success'
    await nextTick()
    expect(panel.panelTabs.value.map((t) => t.key)).toEqual(['l1'])

    // 手动打开后，后续同 key 的 manual 调用完成会原地刷新而不抢焦点
    panel.openPanel('i1')
    expect(panel.activeTabKey.value).toBe('tables:main')
    panel.selectTab('l1')
    expect(panel.activeTabKey.value).toBe('l1')

    const inspect2 = makeToolCall('i2', 'tableInspect', {
      args: { ds: 'main' },
      result: { rev: 2 },
      status: 'pending'
    })
    messages.value = [...messages.value, makeAssistant('a2', [inspect2], 'streaming')]
    await nextTick()
    inspect2.status = 'success'
    await nextTick()

    expect(panel.activeTabKey.value).toBe('l1')
    expect(panel.panelTabs.value.find((t) => t.key === 'tables:main')?.label).toBe('main:2')

    stop()
  })

  it('LRU 上限淘汰：默认 maxTabs=6，selectTab 刷新活跃度且不淘汰当前激活或新开标签；支持 Infinity 不限', async () => {
    const toolMap = { item: defineToolMeta({ name: 'item', renderTo: 'panel' }) }

    const calls = Array.from({ length: 8 }, (_, idx) =>
      makeToolCall(`c${idx + 1}`, 'item', { status: 'pending' })
    )
    const { messages, panel, stop } = setupPanel([], toolMap, { maxTabs: 3 })
    messages.value = [makeAssistant('a1', calls.slice(0, 4), 'streaming')]
    await nextTick()

    for (let i = 0; i < 3; i += 1) {
      calls[i]!.status = 'success'
      await nextTick()
    }
    expect(panel.panelTabs.value.map((t) => t.key)).toEqual(['c1', 'c2', 'c3'])
    expect(panel.activeTabKey.value).toBe('c1')

    // 访问 c2 刷新其 recency，再打开 c4（激活 c4）：未查看过的后台标签 c3（seq=0）优先被淘汰，保留已看过的 c1 与 c2
    panel.selectTab('c2')
    panel.openPanel('c4')
    expect(panel.panelTabs.value.map((t) => t.key)).toEqual(['c1', 'c2', 'c4'])
    expect(panel.activeTabKey.value).toBe('c4')

    // 再切到 c2 并打开 c3：此时最久未访问的已查看标签 c1（seq=1 < c2=4 < c4=3）被淘汰
    panel.selectTab('c2')
    panel.openPanel('c3')
    expect(panel.panelTabs.value.map((t) => t.key)).toEqual(['c2', 'c4', 'c3'])
    expect(panel.activeTabKey.value).toBe('c3')
    stop()

    // 默认 maxTabs = 6，Infinity 可禁用淘汰
    const s1 = setupPanel([], toolMap)
    s1.messages.value = [makeAssistant('b1', calls, 'streaming')]
    await nextTick()
    calls.forEach((c) => (c.status = 'success'))
    await nextTick()
    expect(s1.panel.panelTabs.value).toHaveLength(6)
    s1.stop()

    const freshCalls = Array.from({ length: 8 }, (_, idx) =>
      makeToolCall(`u${idx + 1}`, 'item', { status: 'pending' })
    )
    const s2 = setupPanel([], toolMap, { maxTabs: Number.POSITIVE_INFINITY })
    s2.messages.value = [makeAssistant('b2', freshCalls, 'streaming')]
    await nextTick()
    freshCalls.forEach((c) => (c.status = 'success'))
    await nextTick()
    expect(s2.panel.panelTabs.value).toHaveLength(8)
    s2.stop()
  })

  it('maxTabs=1 且配额已用完时不突破上限也不替换当前激活标签', async () => {
    const toolMap = { item: defineToolMeta({ name: 'item', renderTo: 'panel' }) }
    const { messages, panel, stop } = setupPanel([], toolMap, {
      maxTabs: 1,
      maxAutoFocusPerTurn: 1
    })
    const c1 = makeToolCall('c1', 'item', { status: 'pending' })
    const c2 = makeToolCall('c2', 'item', { status: 'pending' })
    messages.value = [makeAssistant('a1', [c1, c2], 'streaming')]
    await nextTick()

    c1.status = 'success'
    await nextTick()
    c2.status = 'success'
    await nextTick()

    expect(panel.panelTabs.value.map((t) => t.key)).toEqual(['c1'])
    expect(panel.activeTabKey.value).toBe('c1')
    stop()
  })

  it('tabMode 支持 tool（含 call_tool 解包）与 single，且 panelPolicy.resolve 优先级最高', async () => {
    const toolMap = {
      chart: defineToolMeta({
        name: 'chart',
        renderTo: 'panel',
        panelKey: 'tool-key',
        panelAutoOpen: 'manual'
      }),
      table: defineToolMeta({ name: 'table', renderTo: 'panel' })
    }

    // tabMode: 'tool' 且解包 call_tool
    const sTool = setupPanel([], toolMap, { tabMode: 'tool' })
    const t1 = makeToolCall('t1', 'table', { status: 'pending' })
    const t2 = makeToolCall('t2', CALL_TOOL_NAME, {
      args: { name: 'table', arguments: { id: 2 } },
      status: 'pending'
    })
    sTool.messages.value = [makeAssistant('a1', [t1, t2], 'streaming')]
    await nextTick()
    t1.status = 'success'
    await nextTick()
    t2.status = 'success'
    await nextTick()
    expect(sTool.panel.panelTabs.value.map((t) => t.key)).toEqual(['table'])
    expect(sTool.panel.activePanelCallId.value).toBe('t2')
    sTool.stop()

    // tabMode: 'single' + resolve 覆写 chart 的 key 与 autoOpen
    const sSingle = setupPanel([], toolMap, {
      tabMode: 'single',
      resolve: ({ tool }) => {
        if (tool?.name === 'chart') return { key: 'custom-chart', autoOpen: 'success' }
      }
    })
    const tb = makeToolCall('tb', 'table', { status: 'pending' })
    const ch = makeToolCall('ch', 'chart', { status: 'pending' })
    sSingle.messages.value = [makeAssistant('a2', [tb, ch], 'streaming')]
    await nextTick()
    tb.status = 'success'
    await nextTick()
    ch.status = 'success'
    await nextTick()
    expect(sSingle.panel.panelTabs.value.map((t) => t.key)).toEqual(['__single__', 'custom-chart'])
    sSingle.stop()
  })

  it('历史会话回填（已 done 消息整体写入）不会误弹侧边面板', async () => {
    const toolMap = {
      doc: defineToolMeta({ name: 'doc', renderTo: 'panel', panelAutoOpen: 'call' })
    }
    const { messages, panel, stop } = setupPanel([], toolMap)
    messages.value = [
      makeAssistant('hist-1', [makeToolCall('h1', 'doc', { status: 'success' })], 'done')
    ]
    await nextTick()

    expect(panel.panelOpen.value).toBe(false)
    expect(panel.panelTabs.value).toEqual([])

    // 用户手动点击历史卡片仍可正常打开
    panel.openPanel('h1')
    expect(panel.panelOpen.value).toBe(true)
    expect(panel.activePanelCallId.value).toBe('h1')
    stop()
  })

  it('streaming 阶段按 fallback key 打开的标签在结果返回后自动迁移并去重语义 key', async () => {
    const toolMap = {
      inspect: defineToolMeta<{ id?: string }, { id?: string }>({
        name: 'inspect',
        renderTo: 'panel',
        panelAutoOpen: 'call',
        panelKey: (args, _call, result) => {
          const id = result?.id ?? args?.id
          return id ? `entity:${id}` : undefined
        }
      })
    }

    const { messages, panel, stop } = setupPanel([], toolMap)
    const c1 = makeToolCall('c1', 'inspect', { args: '{"id":', status: 'streaming' })
    messages.value = [makeAssistant('a1', [c1], 'streaming')]
    await nextTick()
    expect(panel.activeTabKey.value).toBe('c1')

    c1.arguments = JSON.stringify({ id: 'u1' })
    c1.result = JSON.stringify({ id: 'u1' })
    c1.status = 'success'
    // 触发 messages 浅拷贝通知（模拟 useChat snapshot）
    messages.value = messages.value.slice()
    await nextTick()

    expect(panel.panelTabs.value.map((t) => t.key)).toEqual(['entity:u1'])
    expect(panel.activeTabKey.value).toBe('entity:u1')

    // 新调用直接命中已迁移的 entity:u1，不产生重复 tab
    const c2 = makeToolCall('c2', 'inspect', { args: { id: 'u1' }, status: 'pending' })
    messages.value = [...messages.value, makeAssistant('a2', [c2], 'streaming')]
    await nextTick()
    expect(panel.panelTabs.value.map((t) => t.key)).toEqual(['entity:u1'])
    expect(panel.activePanelCallId.value).toBe('c2')
    stop()
  })
})
