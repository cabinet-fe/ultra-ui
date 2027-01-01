// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { defineComponent, h, nextTick, onMounted, type PropType } from 'vue'

import { defineTool, type ChatToolCall, type ChatTransport } from '../../../chat/types'
import {
  cleanupMountedChats,
  createDeferred,
  expandStepGroup,
  isAfter,
  mountAiChat
} from './_helpers'

afterEach(() => {
  cleanupMountedChats()
})

describe('UAiChat Tools', () => {
  it('defineTool<A, R>() 透传强类型 args/result 给 render 与 panelTitle', async () => {
    interface WeatherArgs {
      city: string
    }
    interface WeatherResult {
      temp: number
      condition: string
    }

    const WeatherPanel = defineComponent({
      props: {
        toolCall: { type: Object as PropType<ChatToolCall>, required: true },
        args: { type: Object as PropType<WeatherArgs | undefined>, default: undefined },
        result: { type: Object as PropType<WeatherResult | undefined>, default: undefined }
      },
      setup(props) {
        return () =>
          h(
            'div',
            { class: 'weather-panel' },
            `${props.args?.city ?? '?'}:${props.result?.temp ?? '-'}°C/${props.result?.condition ?? ''}`
          )
      }
    })

    const weatherTool = defineTool<WeatherArgs, WeatherResult>({
      name: 'getWeather',
      label: '查天气',
      description: '查询天气',
      parameters: { type: 'object', properties: { city: { type: 'string' } } },
      renderTo: 'panel',
      panelTitle: (args) => (args?.city ? `${args.city}天气详情` : '天气详情'),
      render: WeatherPanel,
      execute: (args) => ({ temp: args.city === '杭州' ? 24 : 20, condition: '晴' })
    })

    let round = 0
    const transport: ChatTransport = (_req, handlers) => {
      round++
      if (round === 1) {
        handlers.onToolCall?.({
          id: 'tc-weather',
          name: 'getWeather',
          arguments: JSON.stringify({ city: '杭州' })
        })
        return
      }
      handlers.onTextDelta('杭州今天晴，24°C。')
    }

    const { host, chat } = mountAiChat({ transport, tools: [weatherTool] })
    chat.value?.send('杭州天气？')

    await vi.waitFor(() => {
      expect(
        host.querySelector('.u-tabs-bar__item.is-active .u-ai-side-panel__tab-label')?.textContent
      ).toBe('杭州天气详情')
      expect(host.querySelector('.weather-panel')?.textContent).toBe('杭州:24°C/晴')
    })
  })

  it('工具调用支持 streaming 参数增量分片展示，完整后无缝衔接执行', async () => {
    const finishStream = createDeferred()

    const queryTool = defineTool<{ sql: string }, { rows: number }>({
      name: 'runQuery',
      label: '执行查询',
      description: '执行 SQL',
      parameters: { type: 'object' },
      execute: () => ({ rows: 3 })
    })

    let round = 0
    const transport: ChatTransport = async (_req, handlers) => {
      round++
      if (round === 1) {
        handlers.onToolCallDelta?.({
          id: 'tc-stream',
          name: 'runQuery',
          argumentsDelta: '{"sql":"SELECT '
        })
        await nextTick()
        handlers.onToolCallDelta?.({ id: 'tc-stream', argumentsDelta: '* FROM orders"}' })
        await finishStream.promise
        handlers.onToolCall?.({
          id: 'tc-stream',
          name: 'runQuery',
          arguments: '{"sql":"SELECT * FROM orders"}'
        })
        return
      }
      handlers.onTextDelta('查询完成，共 3 行。')
    }

    const { host, chat } = mountAiChat({ transport, tools: [queryTool] })
    chat.value?.send('查订单')

    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-step-group__title')?.textContent).toContain('执行查询')
    })

    // 展开步骤组验证 streaming 态下参数增量已拼入工具卡片
    await expandStepGroup(host)
    expect(host.querySelector('.u-ai-tool-call.is-streaming')).toBeTruthy()
    expect(host.querySelector('.u-ai-tool-call__summary')?.textContent).toContain(
      'SELECT * FROM orders'
    )

    finishStream.resolve()
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-md')?.textContent).toContain('查询完成，共 3 行。')
    })
  })

  it('parallel: true 相邻工具并行执行并在步骤行展示并行汇总，非并行工具保持串行', async () => {
    const g1 = createDeferred<string>()
    const g2 = createDeferred<string>()
    const events: string[] = []

    const toolA = defineTool({
      name: 'fetchA',
      label: '拉取A',
      description: 'A',
      parameters: {},
      parallel: true,
      execute: async () => {
        events.push('start:A')
        const res = await g1.promise
        events.push('end:A')
        return res
      }
    })
    const toolB = defineTool({
      name: 'fetchB',
      label: '拉取B',
      description: 'B',
      parameters: {},
      parallel: true,
      execute: async () => {
        events.push('start:B')
        const res = await g2.promise
        events.push('end:B')
        return res
      }
    })
    const toolC = defineTool({
      name: 'mergeC',
      label: '汇总C',
      description: 'C',
      parameters: {},
      execute: () => {
        events.push('run:C')
        return 'merged'
      }
    })

    let round = 0
    const transport: ChatTransport = (_req, handlers) => {
      round++
      if (round === 1) {
        handlers.onToolCall?.({ id: 'p1', name: 'fetchA', arguments: '{}' })
        handlers.onToolCall?.({ id: 'p2', name: 'fetchB', arguments: '{}' })
        handlers.onToolCall?.({ id: 'p3', name: 'mergeC', arguments: '{}' })
        return
      }
      handlers.onTextDelta('全部汇总完毕')
    }

    const { host, chat } = mountAiChat({ transport, tools: [toolA, toolB, toolC] })
    chat.value?.send('并行拉取后汇总')

    // A 与 B 同时开始执行，C 仍处于等待（尚未开始）；步骤行展示并行多工具汇总文案
    await vi.waitFor(() => {
      expect(events).toEqual(['start:A', 'start:B'])
      expect(host.querySelector('.u-ai-step-group__title')?.textContent?.trim()).toBe(
        '正在执行 3 个工具'
      )
      expect(host.querySelector('.u-ai-step-group__text')?.textContent).toContain('拉取A、拉取B')
    })

    g2.resolve('B-ok')
    g1.resolve('A-ok')

    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-md')?.textContent).toContain('全部汇总完毕')
    })
    expect(events.at(-1)).toBe('run:C')
  })

  it('普通内联卡片遵循 autoCollapse 契约并支持 tool-<name> 插槽（render 优先于插槽）', async () => {
    const defaultTool = defineTool<{ q: string }, { ok: boolean }>({
      name: 'searchDocs',
      label: '查文档',
      description: '查文档',
      parameters: {},
      execute: () => ({ ok: true })
    })

    const stayOpenTool = defineTool<{ q: string }, { count: number }>({
      name: 'keepOpen',
      label: '常展开',
      description: '常展开',
      parameters: {},
      autoCollapse: false,
      execute: () => ({ count: 7 })
    })

    const renderAutoCollapseTool = defineTool<{ v: string }, { done: boolean }>({
      name: 'customCollapsed',
      label: '自定义可折叠',
      description: '自定义',
      parameters: {},
      autoCollapse: true,
      render: defineComponent({
        props: {
          result: { type: Object as PropType<{ done: boolean } | undefined>, default: undefined }
        },
        setup(props) {
          return () => h('div', { class: 'custom-render-body' }, `render:${props.result?.done}`)
        }
      }),
      execute: () => ({ done: true })
    })

    const slottedTool = defineTool<{ id: number }, { title: string }>({
      name: 'slotTool',
      label: '插槽工具',
      description: '插槽工具',
      parameters: {},
      execute: (args) => ({ title: `item-${args.id}` })
    })

    let round = 0
    const transport: ChatTransport = (_req, handlers) => {
      round++
      if (round === 1) {
        handlers.onToolCall?.({ id: 't1', name: 'searchDocs', arguments: '{"q":"vue"}' })
        handlers.onToolCall?.({ id: 't2', name: 'keepOpen', arguments: '{"q":"pinia"}' })
        handlers.onToolCall?.({ id: 't3', name: 'customCollapsed', arguments: '{"v":"x"}' })
        handlers.onToolCall?.({ id: 't4', name: 'slotTool', arguments: '{"id":9}' })
        return
      }
      handlers.onTextDelta('已执行四个工具')
    }

    const { host, chat } = mountAiChat({
      transport,
      tools: [defaultTool, stayOpenTool, renderAutoCollapseTool, slottedTool],
      slots: {
        'tool-customCollapsed': () => h('div', { class: 'should-not-win' }, 'slot-fallback'),
        'tool-slotTool': ({ args, result }) =>
          h(
            'div',
            { class: 'slot-tool-body' },
            `slot:${(args as { id?: number })?.id}:${(result as { title?: string })?.title}`
          )
      }
    })

    chat.value?.send('执行')
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-md')?.textContent).toContain('已执行四个工具')
    })

    await expandStepGroup(host)
    const cards = [...host.querySelectorAll<HTMLElement>('.u-ai-tool-call')]
    expect(cards).toHaveLength(4)

    // 1. 普通工具默认折叠（autoCollapse 默认 true）
    expect(cards[0]!.classList.contains('is-active')).toBe(false)
    // 2. autoCollapse: false 保持展开
    expect(cards[1]!.classList.contains('is-active')).toBe(true)
    expect(cards[1]!.textContent).toContain('7')
    // 3. render + autoCollapse: true 完成即折叠；手动展开后显示 render 而非插槽
    expect(cards[2]!.classList.contains('is-active')).toBe(false)
    cards[2]!.querySelector<HTMLElement>('.u-collapse__header')!.click()
    await nextTick()
    expect(cards[2]!.querySelector('.custom-render-body')?.textContent).toBe('render:true')
    expect(cards[2]!.querySelector('.should-not-win')).toBeFalsy()
    // 4. tool-<name> 插槽作为自定义内联卡片默认保持展开并接收强类型 args/result
    expect(cards[3]!.classList.contains('is-active')).toBe(true)
    expect(cards[3]!.querySelector('.slot-tool-body')?.textContent).toBe('slot:9:item-9')
  })

  it('renderTo: reply 按有序 parts 在流内与前后文严格交错渲染且不进入步骤行', async () => {
    const ChartWidget = defineComponent({
      props: {
        result: { type: Object as PropType<{ label: string } | undefined>, default: undefined }
      },
      setup(props) {
        return () => h('div', { class: 'reply-chart' }, `chart:${props.result?.label ?? ''}`)
      }
    })

    const chartTool = defineTool<{ name: string }, { label: string }>({
      name: 'renderChart',
      description: '渲染图表',
      parameters: {},
      renderTo: 'reply',
      render: ChartWidget,
      execute: (args) => ({ label: args.name })
    })

    let round = 0
    const transport: ChatTransport = (_req, handlers) => {
      round++
      if (round === 1) {
        handlers.onTextDelta('前半段分析：')
        handlers.onToolCall?.({
          id: 'tc-chart',
          name: 'renderChart',
          arguments: '{"name":"Q1趋势"}'
        })
        return
      }
      handlers.onTextDelta('后半段结论。')
    }

    const { host, chat } = mountAiChat({ transport, tools: [chartTool] })
    chat.value?.send('给个图表')

    await vi.waitFor(() => {
      expect(host.querySelector('.reply-chart')?.textContent).toBe('chart:Q1趋势')
      expect(host.querySelectorAll('.u-ai-md')).toHaveLength(2)
    })

    // 纯 reply 工具不产生步骤行，且在同一 assistant 气泡内按 text -> reply -> text 交错
    expect(host.querySelector('.u-ai-step-group')).toBeFalsy()
    expect(host.querySelectorAll('.u-ai-bubble--assistant')).toHaveLength(1)

    const mds = [...host.querySelectorAll('.u-ai-md')]
    const chartEl = host.querySelector('.u-ai-message-list__reply-tool')!
    expect(mds[0]!.textContent).toContain('前半段分析：')
    expect(mds[1]!.textContent).toContain('后半段结论。')
    expect(isAfter(mds[0]!, chartEl)).toBe(true)
    expect(isAfter(chartEl, mds[1]!)).toBe(true)
  })

  it('renderTo: panel 自动聚焦最新调用，支持关闭、卡片入口切换历史调用、全屏与刷新', async () => {
    let mountCount = 0
    const PreviewPanel = defineComponent({
      props: {
        args: { type: Object as PropType<{ file?: string } | undefined>, default: undefined }
      },
      setup(props) {
        onMounted(() => {
          mountCount += 1
        })
        return () => h('div', { class: 'panel-preview' }, `file:${props.args?.file ?? ''}`)
      }
    })

    const previewTool = defineTool<{ file: string }, { ok: boolean }>({
      name: 'openPreview',
      label: '预览文件',
      description: '预览',
      parameters: {},
      renderTo: 'panel',
      panelWidth: 440,
      panelTitle: (args) => args?.file ?? '预览',
      render: PreviewPanel,
      execute: () => ({ ok: true })
    })

    let round = 0
    const transport: ChatTransport = (_req, handlers) => {
      round++
      if (round === 1) {
        handlers.onToolCall?.({ id: 'p-1', name: 'openPreview', arguments: '{"file":"a.ts"}' })
        handlers.onToolCall?.({ id: 'p-2', name: 'openPreview', arguments: '{"file":"b.ts"}' })
        return
      }
      handlers.onTextDelta('已生成两个预览')
    }

    const { host, chat } = mountAiChat({ transport, tools: [previewTool] })
    chat.value?.send('预览两个文件')

    // 默认单轮只自动聚焦首个完成的调用 a.ts，标签栏同时列出 a.ts 与 b.ts（不抢焦点）
    await vi.waitFor(() => {
      const tabLabels = [...host.querySelectorAll('.u-ai-side-panel__tab-label')].map(
        (el) => el.textContent
      )
      expect(tabLabels).toEqual(['a.ts', 'b.ts'])
      expect(
        host.querySelector('.u-tabs-bar__item.is-active .u-ai-side-panel__tab-label')?.textContent
      ).toBe('a.ts')
      expect(host.querySelector('.panel-preview')?.textContent).toBe('file:a.ts')
    })

    // 点击标签栏第二项切到 b.ts，再切回 a.ts、回到 b.ts
    const tabBtns = [...host.querySelectorAll<HTMLButtonElement>('.u-tabs-bar__item')]
    tabBtns[1]!.click()
    await nextTick()
    expect(host.querySelector('.panel-preview')?.textContent).toBe('file:b.ts')
    tabBtns[0]!.click()
    await nextTick()
    expect(host.querySelector('.panel-preview')?.textContent).toBe('file:a.ts')
    tabBtns[1]!.click()
    await nextTick()
    expect(host.querySelector('.panel-preview')?.textContent).toBe('file:b.ts')

    // 刷新按钮重建面板内组件
    const beforeRefresh = mountCount
    host.querySelector<HTMLButtonElement>('.u-ai-side-panel__refresh')!.click()
    await nextTick()
    expect(mountCount).toBe(beforeRefresh + 1)

    // 全屏与 Escape 退出全屏
    host.querySelector<HTMLButtonElement>('.u-ai-side-panel__fullscreen')!.click()
    await nextTick()
    expect(host.querySelector('.u-ai-side-panel.is-fullscreen')).toBeTruthy()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(host.querySelector('.u-ai-side-panel.is-fullscreen')).toBeFalsy()

    // 关闭单个标签 b.ts 自动切回相邻标签 a.ts
    host
      .querySelectorAll<HTMLButtonElement>('.u-tabs-bar__item')[1]!
      .querySelector<HTMLElement>('.u-tabs-bar__close')!
      .click()
    await nextTick()
    expect(host.querySelectorAll('.u-tabs-bar__item')).toHaveLength(1)
    expect(host.querySelector('.panel-preview')?.textContent).toBe('file:a.ts')

    // 关闭最后一个标签自动收起整个侧边面板
    host
      .querySelector<HTMLButtonElement>('.u-tabs-bar__item')!
      .querySelector<HTMLElement>('.u-tabs-bar__close')!
      .click()
    await nextTick()
    expect(host.querySelector('.u-ai-side-panel')).toBeFalsy()

    // 展开步骤组并点击第一个工具卡的「查看面板」重新打开并恢复 a.ts 标签
    await expandStepGroup(host)
    const cards = [...host.querySelectorAll<HTMLElement>('.u-ai-tool-call')]
    cards[0]!.querySelector<HTMLElement>('.u-collapse__header')!.click()
    await nextTick()
    cards[0]!.querySelector<HTMLButtonElement>('.u-ai-tool-call__panel-entry button')!.click()
    await nextTick()

    expect(host.querySelectorAll('.u-tabs-bar__item')).toHaveLength(1)
    expect(
      host.querySelector('.u-tabs-bar__item.is-active .u-ai-side-panel__tab-label')?.textContent
    ).toBe('a.ts')
    expect(host.querySelector('.panel-preview')?.textContent).toBe('file:a.ts')

    // 点击卡片「查看面板」同样可把已关闭的 b.ts 恢复进标签栏
    cards[1]!.querySelector<HTMLElement>('.u-collapse__header')!.click()
    await nextTick()
    cards[1]!.querySelector<HTMLButtonElement>('.u-ai-tool-call__panel-entry button')!.click()
    await nextTick()
    expect(
      [...host.querySelectorAll('.u-ai-side-panel__tab-label')].map((el) => el.textContent)
    ).toEqual(['a.ts', 'b.ts'])
    expect(host.querySelector('.panel-preview')?.textContent).toBe('file:b.ts')

    // 点击面板右上角关闭按钮关闭整个面板
    host.querySelector<HTMLButtonElement>('.u-ai-side-panel__close')!.click()
    await nextTick()
    expect(host.querySelector('.u-ai-side-panel')).toBeFalsy()
  })

  it('UAiChat 透传 panelPolicy 支持 tabKey 复用、panelAutoOpen 与 LRU 上限控制', async () => {
    const fileTool = defineTool<{ file: string; rev: number }, { ok: boolean }>({
      name: 'openFile',
      label: '打开文件',
      description: '打开文件预览',
      parameters: {},
      renderTo: 'panel',
      panelKey: (args) => (args?.file ? `file:${args.file}` : undefined),
      panelTitle: (args) => `${args?.file ?? ''}#${args?.rev ?? 0}`,
      render: defineComponent({
        props: {
          args: {
            type: Object as PropType<{ file?: string; rev?: number } | undefined>,
            default: undefined
          }
        },
        setup(props) {
          return () =>
            h('div', { class: 'reuse-preview' }, `${props.args?.file}:${props.args?.rev}`)
        }
      }),
      execute: () => ({ ok: true })
    })

    let round = 0
    const transport: ChatTransport = (_req, handlers) => {
      round++
      if (round === 1) {
        handlers.onToolCall?.({ id: 'f-1', name: 'openFile', arguments: '{"file":"a.ts","rev":1}' })
        handlers.onToolCall?.({ id: 'f-2', name: 'openFile', arguments: '{"file":"a.ts","rev":2}' })
        return
      }
      handlers.onTextDelta('已更新预览')
    }

    const { host, chat } = mountAiChat({
      transport,
      tools: [fileTool],
      panelPolicy: { maxTabs: 2 }
    })
    chat.value?.send('连续打开 a.ts')

    await vi.waitFor(() => {
      expect(
        [...host.querySelectorAll('.u-ai-side-panel__tab-label')].map((el) => el.textContent)
      ).toEqual(['a.ts#2'])
      expect(host.querySelector('.reuse-preview')?.textContent).toBe('a.ts:2')
    })
  })

  it('terminal 工具成功直接收敛不再请求模型，失败时照常回灌；maxToolRounds 限制循环收敛', async () => {
    let terminalRounds = 0
    const onFinishTerminal = vi.fn()
    let shouldFail = false

    const terminalTool = defineTool<{ answer: string }, { rendered: string }>({
      name: 'finalCard',
      label: '最终卡片',
      description: '终结工具',
      parameters: {},
      terminal: true,
      renderTo: 'reply',
      render: defineComponent({
        props: {
          result: { type: Object as PropType<{ rendered: string } | undefined>, default: undefined }
        },
        setup(props) {
          return () => h('div', { class: 'terminal-card' }, props.result?.rendered ?? '')
        }
      }),
      execute: (args) => {
        if (shouldFail) throw new Error('卡片构建失败')
        return { rendered: `卡片:${args.answer}` }
      }
    })

    const terminalTransport: ChatTransport = (_req, handlers) => {
      terminalRounds++
      if (terminalRounds === 1) {
        handlers.onToolCall?.({ id: 'term-1', name: 'finalCard', arguments: '{"answer":"完成"}' })
      } else {
        handlers.onTextDelta('失败后的文字兜底')
      }
    }

    const m1 = mountAiChat({
      transport: terminalTransport,
      tools: [terminalTool],
      onFinish: onFinishTerminal
    })
    m1.chat.value?.send('直接出卡')
    await vi.waitFor(() => {
      expect(m1.host.querySelector('.terminal-card')?.textContent).toBe('卡片:完成')
      expect(onFinishTerminal).toHaveBeenCalledTimes(1)
    })
    // 成功命中 terminal，不再发起第二轮请求
    expect(terminalRounds).toBe(1)
    m1.unmount()

    // terminal 工具执行失败：错误回灌模型进入第二轮
    terminalRounds = 0
    shouldFail = true
    const m2 = mountAiChat({ transport: terminalTransport, tools: [terminalTool] })
    m2.chat.value?.send('失败回灌')
    await vi.waitFor(() => {
      expect(m2.host.querySelector('.u-ai-md')?.textContent).toContain('失败后的文字兜底')
    })
    expect(terminalRounds).toBe(2)
    m2.unmount()

    // maxToolRounds 收敛防止无限工具循环
    let loopRounds = 0
    const onLoopFinish = vi.fn()
    const loopTool = defineTool({
      name: 'ping',
      description: 'ping',
      parameters: {},
      execute: () => 'pong'
    })
    const loopTransport: ChatTransport = (_req, handlers) => {
      loopRounds++
      handlers.onToolCall?.({ id: `loop-${loopRounds}`, name: 'ping', arguments: '{}' })
    }

    const m3 = mountAiChat({
      transport: loopTransport,
      tools: [loopTool],
      maxToolRounds: 2,
      onFinish: onLoopFinish
    })
    m3.chat.value?.send('一直 ping')
    await vi.waitFor(() => {
      expect(onLoopFinish).toHaveBeenCalledTimes(1)
    })
    expect(loopRounds).toBe(2)
  })
})
