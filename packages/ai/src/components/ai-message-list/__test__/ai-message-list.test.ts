// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, defineComponent, h, nextTick, reactive, ref, type PropType } from 'vue'

import { UAiMessageList } from '..'
import type {
  ChatAssistantMessage,
  ChatMessage,
  ChatMessagePart,
  ChatToolCall,
  ChatToolMeta
} from '../../../chat/types'
import type { AiMessageListExposed, AiMessageListProps } from '../../../types'
import type { AiOrbStatus } from '../../_shared/orb/types'

/** 粒子球渲染器桩：记下收到的状态（happy-dom 无 WebGL，真实渲染器只会返回 null） */
const orb = vi.hoisted(() => {
  const renderer = {
    setStatus: vi.fn<(status: AiOrbStatus) => void>(),
    trigger: vi.fn(),
    setTint: vi.fn(),
    poke: vi.fn(),
    resize: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    renderOnce: vi.fn()
  }
  return {
    renderer,
    createOrbRenderer: vi.fn(
      (_canvas: HTMLCanvasElement, _options: { size: number; status?: AiOrbStatus }) => renderer
    )
  }
})

vi.mock('../../_shared/orb/orb-renderer', () => ({ createOrbRenderer: orb.createOrbRenderer }))

let warnSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  orb.renderer.setStatus.mockClear()
  orb.createOrbRenderer.mockClear()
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

function assistantMsg(
  id: string,
  parts: ChatMessagePart[],
  status: ChatAssistantMessage['status'] = 'done',
  extra?: Partial<Omit<ChatAssistantMessage, 'id' | 'role' | 'parts' | 'status'>>
): ChatAssistantMessage {
  return { id, role: 'assistant', parts, status, ...extra }
}

function textPart(id: string, text: string): ChatMessagePart {
  return { type: 'text', id, text }
}

function toolPart(id: string, toolCall: ChatToolCall): ChatMessagePart {
  return { type: 'tool', id, toolCall }
}

function mountList(
  props: AiMessageListProps & Record<string, unknown>,
  slots?: Record<string, (scope?: any) => any>
) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const listRef = ref<AiMessageListExposed>()
  const app = createApp({ render: () => h(UAiMessageList, { ref: listRef, ...props }, slots) })
  app.mount(host)

  return {
    host,
    list: listRef,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('UAiMessageList', () => {
  it('无 DI 独立挂载无 Vue warning，正确渲染消息轮次、welcome 与 #welcome 插槽', async () => {
    const onWelcomeClick = vi.fn()
    const m1 = mountList({ messages: [], welcome: ['建议问题 A'], onWelcomeClick })
    expect(
      m1.host.querySelector('.u-ai-message-list__welcome')?.classList.contains('is-empty')
    ).toBe(true)
    expect(m1.host.querySelector('.u-ai-message-list__welcome-item')?.textContent).toBe(
      '建议问题 A'
    )
    m1.host.querySelector<HTMLElement>('.u-ai-message-list__welcome-item')!.click()
    expect(onWelcomeClick).toHaveBeenCalledWith('建议问题 A')
    m1.unmount()

    // 多条 welcome + welcomeTitle 在空会话一次性全部展示，任意一条点击直达
    const onMultiWelcomeClick = vi.fn()
    const mMulti = mountList({
      messages: [],
      welcome: ['问题 1', '问题 2', '问题 3'],
      welcomeTitle: '有什么可以帮你？',
      onWelcomeClick: onMultiWelcomeClick
    })
    expect(
      mMulti.host.querySelector('.u-ai-message-list__welcome-title')?.textContent?.trim()
    ).toBe('有什么可以帮你？')
    const items = mMulti.host.querySelectorAll<HTMLButtonElement>(
      '.u-ai-message-list__welcome-item'
    )
    expect(items).toHaveLength(3)
    items[2]!.click()
    expect(onMultiWelcomeClick).toHaveBeenCalledWith('问题 3')
    mMulti.unmount()

    // 有消息且未配追问时不重复展示静态 welcome
    const mWithMsg = mountList({
      messages: [{ id: 'u1', role: 'user', content: 'hi' }],
      welcome: ['开场 1', '开场 2']
    })
    expect(
      mWithMsg.host.querySelector('.u-ai-message-list__welcome')?.classList.contains('is-empty')
    ).toBe(false)
    expect(mWithMsg.host.querySelectorAll('.u-ai-message-list__welcome-item')).toHaveLength(0)
    mWithMsg.unmount()

    // 有消息 + 受控 suggestions 时优先展示动态追问
    const onSuggestClick = vi.fn()
    const mSuggest = mountList({
      messages: [{ id: 'u1', role: 'user', content: 'hi' }],
      welcome: ['开场 1'],
      suggestions: ['追问 A', '追问 B'],
      onWelcomeClick: onSuggestClick
    })
    const suggestItems = mSuggest.host.querySelectorAll<HTMLButtonElement>(
      '.u-ai-message-list__welcome-item'
    )
    expect(suggestItems).toHaveLength(2)
    suggestItems[1]!.click()
    expect(onSuggestClick).toHaveBeenCalledWith('追问 B')
    mSuggest.unmount()

    // getSuggestions：running true -> false 且末尾 assistant done 后自动拉取，收尾停留结束后展示，新轮次开始清空
    vi.useFakeTimers()
    try {
      const runningAuto = ref(true)
      const autoMsgs = ref<ChatMessage[]>([
        { id: 'u1', role: 'user', content: 'hi' },
        assistantMsg('a1', [textPart('p1', 'ok')])
      ])
      let resolveFirst!: (val: string[]) => void
      const getSuggestions = vi.fn(
        () =>
          new Promise<string[]>((resolve) => {
            resolveFirst = resolve
          })
      )
      const hostAuto = document.createElement('div')
      document.body.appendChild(hostAuto)
      const appAuto = createApp({
        render: () =>
          h(UAiMessageList, {
            messages: autoMsgs.value,
            running: runningAuto.value,
            getSuggestions
          })
      })
      appAuto.mount(hostAuto)
      runningAuto.value = false
      await nextTick()
      expect(getSuggestions).toHaveBeenCalledTimes(1)
      resolveFirst(['动态追问 1', '动态追问 2'])
      await Promise.resolve()
      await vi.advanceTimersByTimeAsync(2500)
      await nextTick()
      expect(hostAuto.querySelectorAll('.u-ai-message-list__welcome-item')).toHaveLength(2)
      // 新一轮开始后旧结果清空
      runningAuto.value = true
      await nextTick()
      expect(hostAuto.querySelectorAll('.u-ai-message-list__welcome-item')).toHaveLength(0)
      appAuto.unmount()
      hostAuto.remove()
    } finally {
      vi.useRealTimers()
    }

    // 自定义 #welcome 插槽；running: true 时原位切回工作态
    const running = ref(false)
    const host2 = document.createElement('div')
    document.body.appendChild(host2)
    const app2 = createApp({
      render: () =>
        h(
          UAiMessageList,
          { messages: [], running: running.value },
          { welcome: () => h('div', { class: 'custom-welcome-slot' }, '自定义欢迎区') }
        )
    })
    app2.mount(host2)
    expect(host2.querySelector('.custom-welcome-slot')?.textContent).toBe('自定义欢迎区')

    running.value = true
    await nextTick()
    expect(host2.querySelector('.custom-welcome-slot')).toBeFalsy()
    expect(host2.querySelector('.u-ai-message-list__working')?.textContent).toContain('工作中')
    app2.unmount()
    host2.remove()

    const vueWarnings = warnSpy.mock.calls.filter((args) =>
      args.some((arg) => typeof arg === 'string' && arg.includes('[Vue warn]'))
    )
    expect(vueWarnings).toEqual([])
  })

  it('支持 showWelcome: false 与 showNavigator: false 控制显隐，已落定轮次带 is-settled', async () => {
    const messages: ChatMessage[] = [
      { id: 'u1', role: 'user', content: 'Q1' },
      assistantMsg('a1', [textPart('p1', 'A1')]),
      { id: 'u2', role: 'user', content: 'Q2' },
      assistantMsg('a2', [textPart('p2', 'A2')]),
      { id: 'u3', role: 'user', content: 'Q3' },
      assistantMsg('a3', [textPart('p3', 'A3')])
    ]
    const { host, unmount } = mountList({
      messages,
      welcome: '提示',
      showWelcome: false,
      showNavigator: false
    })

    expect(host.querySelectorAll('.u-ai-message-list__turn.is-settled')).toHaveLength(3)
    expect(host.querySelector('.u-ai-message-list__welcome')).toBeFalsy()
    expect(host.querySelector('.u-ai-session-nav')).toBeFalsy()
    unmount()
  })

  it('独立传 tools / toolIcons / #tool-<name> 插槽，并触发 respond / open-panel / preview-image / regenerate / edit', async () => {
    const CustomIcon = defineComponent({ setup: () => () => h('svg', { class: 'list-tool-icon' }) })
    const ReplyCard = defineComponent({
      props: { toolCall: { type: Object as PropType<ChatToolCall>, required: true } },
      setup: (props) => () => h('div', { class: 'reply-card' }, `reply:${props.toolCall.name}`)
    })
    const tools: ChatToolMeta[] = [
      { name: 'confirmTool', label: '确认工具' },
      { name: 'panelTool', label: '面板工具', renderTo: 'panel' },
      { name: 'replyTool', renderTo: 'reply', render: ReplyCard },
      { name: 'slotTool', label: '插槽工具' }
    ]
    const messages: ChatMessage[] = [
      {
        id: 'u1',
        role: 'user',
        content: '提问',
        attachments: [
          { name: 'img.png', mimeType: 'image/png', size: 10, dataUrl: 'data:image/png;base64,CC' }
        ]
      },
      assistantMsg('a1', [
        toolPart('tp1', {
          id: 'c1',
          name: 'confirmTool',
          arguments: '{}',
          status: 'awaiting-confirm'
        }),
        toolPart('tp2', { id: 'c2', name: 'panelTool', arguments: '{}', status: 'success' }),
        toolPart('tp4', {
          id: 'c4',
          name: 'slotTool',
          arguments: '{}',
          result: 'ok',
          status: 'success'
        }),
        textPart('txt1', '最终答复'),
        toolPart('tp3', { id: 'c3', name: 'replyTool', arguments: '{}', status: 'success' })
      ])
    ]

    const onRespond = vi.fn()
    const onRegenerate = vi.fn()
    const onOpenPanel = vi.fn()
    const onPreviewImage = vi.fn()
    const onEdit = vi.fn()

    const { host, unmount } = mountList(
      {
        messages,
        tools,
        toolIcons: { slotTool: CustomIcon },
        onRespond,
        onRegenerate,
        onOpenPanel,
        onPreviewImage,
        onEdit
      },
      {
        'tool-slotTool': (scope) =>
          h('div', { class: 'list-slot-tool' }, `slot:${scope.toolCall.id}:${String(scope.result)}`)
      }
    )

    // reply 工具渲染在回复流
    expect(host.querySelector('.u-ai-message-list__reply-tool .reply-card')?.textContent).toBe(
      'reply:replyTool'
    )

    // 点击用户消息图片预览
    host.querySelector<HTMLElement>('.u-ai-bubble__attachments .u-ai-attachments__image')!.click()
    expect(onPreviewImage).toHaveBeenCalledTimes(1)
    expect(onPreviewImage).toHaveBeenCalledWith('data:image/png;base64,CC', 'img.png')

    // 点击重新生成
    host.querySelector<HTMLElement>('[title="重新生成"]')!.click()
    expect(onRegenerate).toHaveBeenCalledWith('a1')

    // 展开步骤行验证 toolIcons、#tool-slotTool、respond 与 open-panel
    host.querySelector<HTMLElement>('.u-ai-step-group__bar')!.click()
    await nextTick()
    expect(host.querySelector('.list-tool-icon')).toBeTruthy()

    // 点击审批批准
    const approveBtn = [
      ...host.querySelectorAll<HTMLElement>('.u-ai-tool-call__confirm button')
    ].find((b) => b.textContent?.includes('批准'))!
    approveBtn.click()
    expect(onRespond).toHaveBeenCalledWith('c1', true)

    // slotTool 有自定义插槽，落定后默认保持展开；panelTool 需点击展开后点「查看面板」
    expect(host.querySelector('.list-slot-tool')?.textContent).toBe('slot:c4:ok')
    const headers = host.querySelectorAll<HTMLElement>('.u-ai-tool-call .u-collapse__header')
    headers[1]!.click()
    await nextTick()
    await nextTick()
    host.querySelector<HTMLElement>('.u-ai-tool-call__panel-entry button')!.click()
    expect(onOpenPanel).toHaveBeenCalledTimes(1)
    expect(onOpenPanel).toHaveBeenCalledWith('c2')
    unmount()
  })

  it('expose scrollToLatest 与 jumpToTurn 控制列表滚动与吸底态', async () => {
    const messages: ChatMessage[] = [
      { id: 'u1', role: 'user', content: '一' },
      assistantMsg('a1', [textPart('p1', '答一')]),
      { id: 'u2', role: 'user', content: '二' },
      assistantMsg('a2', [textPart('p2', '答二')])
    ]
    const { host, list, unmount } = mountList({ messages })

    const container = host.querySelector<HTMLElement>(
      '.u-ai-message-list__scroll .u-scroll__container'
    )!
    const scrolled: { top?: number; behavior?: ScrollBehavior }[] = []
    container.scrollTo = ((opts: ScrollToOptions) => {
      scrolled.push({ top: opts.top, behavior: opts.behavior })
    }) as typeof container.scrollTo

    // 调用 jumpToTurn 取消吸底并滚向目标轮次
    list.value?.jumpToTurn('u1')
    await nextTick()
    expect(scrolled).toHaveLength(1)
    expect(scrolled[0]?.behavior).toBe('smooth')
    expect(host.querySelector('.u-ai-message-list__to-latest')).toBeTruthy()

    // 调用 scrollToLatest 恢复吸底
    await list.value?.scrollToLatest()
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-message-list__to-latest')).toBeFalsy()
    })
    expect(scrolled.length).toBeGreaterThanOrEqual(2)
    unmount()
  })

  it('吉祥物栏的异步粒子球状态跟随生成阶段：思考 → 工具调用 → 正文输出 → 空闲', async () => {
    const running = ref(true)
    const msg = reactive<ChatAssistantMessage>({
      id: 'a1',
      role: 'assistant',
      parts: [{ type: 'reasoning', id: 'r1', text: '先想想', streaming: true }],
      status: 'streaming'
    })
    const messages = reactive<ChatMessage[]>([{ id: 'u1', role: 'user', content: '执行任务' }, msg])
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp({ render: () => h(UAiMessageList, { messages, running: running.value }) })
    app.mount(host)

    const lastStatus = () =>
      orb.renderer.setStatus.mock.calls.at(-1)?.[0] ??
      orb.createOrbRenderer.mock.calls.at(-1)?.[1]?.status

    await vi.waitFor(() => {
      expect(lastStatus()).toBe('thinking')
    })

    // 工具调用未结束 → tool-calling
    const call = reactive<ChatToolCall>({
      id: 't1',
      name: 'bash',
      arguments: '{}',
      status: 'pending'
    })
    msg.parts.push({ type: 'tool', id: 'tp1', toolCall: call })
    await nextTick()
    expect(lastStatus()).toBe('tool-calling')

    call.status = 'running'
    await nextTick()
    expect(lastStatus()).toBe('tool-calling')

    // 调用结束、开始写正文 → speaking
    call.status = 'success'
    msg.parts.push({ type: 'text', id: 'txt1', text: '结论' })
    await nextTick()
    expect(lastStatus()).toBe('speaking')

    running.value = false
    await nextTick()
    expect(lastStatus()).toBe('idle')

    app.unmount()
    host.remove()
  })
})

const isAfter = (a: Element, b: Element) =>
  !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

describe('UAiMessageList v3 parts 排布与过程收拢', () => {
  const ReplyCard = defineComponent({
    props: { toolCall: { type: Object as PropType<ChatToolCall>, required: true } },
    setup: (props) => () => h('div', { class: 'reply-card' }, props.toolCall.id)
  })
  const tools: ChatToolMeta[] = [{ name: 'askQuestion', renderTo: 'reply', render: ReplyCard }]

  it('同条消息内 text 与 reply 工具按 parts 顺序交错渲染，同一气泡只挂一次状态与操作区，复制完整正文', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })

    const { host, unmount } = mountList({
      messages: [
        { id: 'u1', role: 'user', content: '帮我建模' },
        assistantMsg(
          'a1',
          [
            textPart('t1', '先说一句'),
            toolPart('tp1', { id: 'q1', name: 'askQuestion', arguments: '{}', status: 'pending' }),
            textPart('t2', '再补充')
          ],
          'error'
        )
      ],
      tools,
      showWelcome: false,
      showNavigator: false
    })

    const bubble = host.querySelector('.u-ai-bubble--assistant')!
    const stubs = [...bubble.querySelectorAll('.u-ai-md')]
    const card = bubble.querySelector('.u-ai-message-list__reply-tool')!
    expect(host.querySelectorAll('.u-ai-bubble--assistant')).toHaveLength(1)
    expect(stubs.map((el) => el.textContent)).toEqual(['先说一句', '再补充'])
    expect(isAfter(stubs[0]!, card)).toBe(true)
    expect(isAfter(card, stubs[1]!)).toBe(true)
    expect(bubble.querySelectorAll('.u-ai-bubble__status')).toHaveLength(1)
    expect(bubble.querySelector('.u-ai-bubble__status')?.textContent?.trim()).toBe('生成出错')
    expect(host.querySelectorAll('[title="复制"]')).toHaveLength(1)

    host.querySelector<HTMLElement>('[title="复制"]')!.click()
    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('先说一句再补充')
    })
    vi.unstubAllGlobals()
    unmount()
  })

  it('多段轮次结束后收拢全部过程进单个已完成容器，展开按序可见，复制仅复制最终回复', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })

    const running = ref(true)
    const msg4 = reactive<ChatAssistantMessage>(
      assistantMsg(
        'a4',
        [toolPart('tp2', { id: 't2', name: 'write', arguments: '{}', status: 'running' })],
        'streaming'
      )
    )
    const messages = reactive<ChatMessage[]>([
      { id: 'u1', role: 'user', content: '帮我建表' },
      assistantMsg('a1', [
        { type: 'reasoning', id: 'r1', text: '先思考方案' },
        textPart('txt1', '我先确认几个取舍'),
        toolPart('tp-q1', {
          id: 'q1',
          name: 'askQuestion',
          arguments: '{}',
          status: 'success',
          result: '已选'
        })
      ]),
      assistantMsg('a2', [
        toolPart('tp1', { id: 't1', name: 'bash', arguments: '{}', status: 'success' })
      ]),
      assistantMsg('a3', [textPart('txt2', '库内暂无表，开始建表')]),
      msg4
    ])

    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp({
      render: () =>
        h(UAiMessageList, {
          messages,
          tools,
          running: running.value,
          showWelcome: false,
          showNavigator: false
        })
    })
    app.mount(host)

    // live 期：按段展开可见，且不能弹出复制/重置按钮
    expect(host.querySelector('.u-ai-bubble__actions')).toBeFalsy()
    expect(host.querySelectorAll('.u-ai-step-group').length).toBeGreaterThanOrEqual(2)
    expect(host.querySelectorAll('.u-ai-bubble--assistant')).toHaveLength(2)

    // 轮次结束：补上最终回复并落定
    const part4 = msg4.parts[0]!
    if (part4.type === 'tool') part4.toolCall.status = 'success'
    msg4.status = 'done'
    messages.push(assistantMsg('a5', [textPart('txt3', '已完成全部 6 张表的创建。')]))
    running.value = false
    await nextTick()

    // 外层仅保留 1 个收起的已完成容器 + 1 个最终回复气泡
    const groups = host.querySelectorAll('.u-ai-step-group')
    expect(groups).toHaveLength(1)
    expect(groups[0]!.classList.contains('is-settled')).toBe(true)
    expect(groups[0]!.classList.contains('is-expanded')).toBe(false)
    expect(groups[0]!.querySelector('.u-ai-step-group__title')?.textContent).toBe('已完成 4 个步骤')

    const outerBubbles = [...host.querySelectorAll('.u-ai-bubble--assistant')]
    expect(outerBubbles).toHaveLength(1)
    expect(outerBubbles[0]!.querySelector('.u-ai-md')?.textContent).toBe(
      '已完成全部 6 张表的创建。'
    )
    expect(host.querySelector('.u-ai-message-list__reply-tool')).toBeFalsy()

    // 复制只复制最终回复内容
    host.querySelector<HTMLElement>('[title="复制"]')!.click()
    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('已完成全部 6 张表的创建。')
    })

    // 展开已完成容器后，按时间顺序展示思考、中间文本、中间 reply 卡片与工具调用，且过程气泡无操作区
    groups[0]!.querySelector<HTMLElement>('.u-ai-step-group__bar')!.click()
    await nextTick()

    const content = groups[0]!.querySelector('.u-ai-step-group__content')!
    expect(content).toBeTruthy()
    expect(content.querySelector('.u-ai-reasoning')).toBeTruthy()
    expect(content.querySelectorAll('.u-ai-bubble--assistant')).toHaveLength(2)
    expect(content.querySelector('.u-ai-bubble__actions')).toBeFalsy()
    expect(
      content.querySelector('.u-ai-message-list__process-reply .reply-card')?.textContent
    ).toBe('q1')
    expect(content.querySelectorAll('.u-ai-tool-call')).toHaveLength(2)

    const reasoningEl = content.querySelector('.u-ai-reasoning')!
    const midText1 = content.querySelectorAll('.u-ai-bubble--assistant')[0]!
    const tool1 = content.querySelectorAll('.u-ai-tool-call')[0]!
    const midText2 = content.querySelectorAll('.u-ai-bubble--assistant')[1]!
    const tool2 = content.querySelectorAll('.u-ai-tool-call')[1]!
    expect(isAfter(reasoningEl, midText1)).toBe(true)
    expect(isAfter(midText1, tool1)).toBe(true)
    expect(isAfter(tool1, midText2)).toBe(true)
    expect(isAfter(midText2, tool2)).toBe(true)

    vi.unstubAllGlobals()
    app.unmount()
    host.remove()
  })

  it('仅含中间文本的多段轮次结束后，完成容器标题显示「已完成」', () => {
    const { host, unmount } = mountList({
      messages: [
        { id: 'u1', role: 'user', content: '问题' },
        assistantMsg('a1', [textPart('t1', '先看下情况')]),
        assistantMsg('a2', [textPart('t2', '这是最终结论')])
      ],
      running: false,
      showWelcome: false,
      showNavigator: false
    })

    const group = host.querySelector('.u-ai-step-group.is-settled')!
    expect(group).toBeTruthy()
    expect(group.querySelector('.u-ai-step-group__title')?.textContent).toBe('已完成')
    expect(host.querySelectorAll('.u-ai-bubble--assistant')).toHaveLength(1)
    expect(host.querySelector('.u-ai-md')?.textContent).toBe('这是最终结论')
    unmount()
  })
})
