// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { h, nextTick, ref } from 'vue'

import { createOpenAITransport } from '../../../chat/transports/openai'
import type {
  ChatAssistantMessage,
  ChatAttachment,
  ChatMessage,
  ChatTransport,
  ChatTransportRequest
} from '../../../chat/types'
import type { ChatModelOption } from '../../../providers'
import {
  cleanupMountedChats,
  click,
  createDeferred,
  expandStepGroup,
  mountAiChat,
  submitComposer
} from './_helpers'

afterEach(() => {
  cleanupMountedChats()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('UAiChat Core', () => {
  it('基础流式对话采用 v3 parts 模型并支持 v-model:messages、事件回调与复制操作', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    const origClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    try {
      const gate = createDeferred()
      const onSend = vi.fn()
      const onFinish = vi.fn()
      const messages = ref<ChatMessage[]>([])

      const transport: ChatTransport = async (_req, handlers) => {
        handlers.onTextDelta('你好，')
        await gate.promise
        handlers.onTextDelta('欢迎使用 v3 引擎。')
      }

      const { host } = mountAiChat({
        transport,
        messages,
        welcome: '有什么可以帮你？',
        onSend,
        onFinish
      })

      // 空状态展示欢迎语，点击快捷提问直接发送
      const welcomeBtn = host.querySelector<HTMLElement>('.u-ai-message-list__welcome-item')
      expect(welcomeBtn?.textContent).toContain('有什么可以帮你？')
      welcomeBtn!.click()

      await vi.waitFor(() => {
        expect(host.querySelector('.u-ai-bubble--user .u-ai-bubble__text')?.textContent).toBe(
          '有什么可以帮你？'
        )
        expect(host.querySelector('.u-ai-md')?.textContent).toContain('你好，')
      })

      // 流式中不渲染步骤行（单轮纯文本）且不渲染操作按钮
      expect(host.querySelector('.u-ai-step-group')).toBeFalsy()
      expect(host.querySelector('.u-ai-bubble__actions')).toBeFalsy()

      gate.resolve()
      await vi.waitFor(() => {
        expect(host.querySelector('.u-ai-md')?.textContent).toContain('你好，欢迎使用 v3 引擎。')
        expect(host.querySelector('.u-ai-bubble__actions')).toBeTruthy()
      })

      expect(onSend).toHaveBeenCalledTimes(1)
      expect(onFinish).toHaveBeenCalledTimes(1)
      expect(messages.value).toHaveLength(2)
      const assistant = messages.value[1] as ChatAssistantMessage
      expect(assistant.role).toBe('assistant')
      expect(assistant.status).toBe('done')
      expect(assistant.parts).toEqual([
        expect.objectContaining({ type: 'text', text: '你好，欢迎使用 v3 引擎。' })
      ])

      // 复制按钮写入剪贴板
      const copyBtn = host.querySelector<HTMLButtonElement>(
        '.u-ai-bubble__actions button[title="复制"]'
      )
      expect(copyBtn).toBeTruthy()
      click(copyBtn!)
      await vi.waitFor(() => {
        expect(writeText).toHaveBeenCalledWith('你好，欢迎使用 v3 引擎。')
      })
    } finally {
      if (origClipboard) {
        Object.defineProperty(navigator, 'clipboard', origClipboard)
      } else {
        Reflect.deleteProperty(navigator, 'clipboard')
      }
    }
  })

  it('思考过程流式展示并在折叠卸载重挂载后保留持久化耗时', async () => {
    vi.useFakeTimers({
      toFake: ['setTimeout', 'setInterval', 'clearTimeout', 'clearInterval', 'Date']
    })
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'))

    const finishThink = createDeferred()
    const messages = ref<ChatMessage[]>([])

    const transport: ChatTransport = async (_req, handlers) => {
      handlers.onReasoningDelta?.('第一步：拆解问题\n第二步：核对约束')
      await finishThink.promise
      handlers.onTextDelta('最终结论如下。')
    }

    const { host, chat } = mountAiChat({ transport, messages })
    chat.value?.send('分析一下')
    await nextTick()
    await nextTick()

    expect(host.querySelector('.u-ai-step-group__title')?.textContent).toContain('思考中')

    // 推进 3 秒后结束思考并输出正文
    vi.advanceTimersByTime(3000)
    finishThink.resolve()
    await Promise.resolve()
    await nextTick()
    await nextTick()
    await nextTick()

    const assistant = messages.value[1] as ChatAssistantMessage
    const reasoningPart = assistant.parts.find((p) => p.type === 'reasoning')
    expect(reasoningPart).toBeTruthy()
    expect(reasoningPart?.streaming).toBe(false)
    expect(reasoningPart?.durationMs).toBeGreaterThanOrEqual(3000)

    // 展开步骤组查看思考块标题（持久化耗时）
    await expandStepGroup(host)
    expect(host.querySelector('.u-ai-reasoning__title')?.textContent).toBe('思考了 3s')

    // 折叠再重展开步骤组，耗时仍从 part.durationMs 恢复
    host.querySelector<HTMLElement>('.u-ai-step-group__bar')!.click()
    await nextTick()
    expect(host.querySelector('.u-ai-reasoning')).toBeFalsy()

    host.querySelector<HTMLElement>('.u-ai-step-group__bar')!.click()
    await nextTick()
    expect(host.querySelector('.u-ai-reasoning__title')?.textContent).toBe('思考了 3s')
  })

  it('支持模型与推理等级选择，未传 models 时自动回落至 OpenAITransport.models', async () => {
    const models: ChatModelOption[] = [
      { id: 'gpt-4o', label: 'GPT-4o', providerId: 'openai' },
      {
        id: 'o3-mini',
        label: 'o3-mini',
        providerId: 'openai',
        defaultReasoningLevel: 'medium',
        reasoningLevels: [
          { value: 'low', label: '低' },
          { value: 'medium', label: '中' },
          { value: 'high', label: '高' }
        ]
      }
    ]

    const requests: ChatTransportRequest[] = []
    const transport: ChatTransport = (req, handlers) => {
      requests.push(req)
      handlers.onTextDelta('ok')
    }

    const selectedModel = ref<string | undefined>('gpt-4o')
    const selectedReasoning = ref<string | undefined>(undefined)

    const { host, chat, unmount } = mountAiChat({
      transport,
      models,
      model: selectedModel,
      reasoningLevel: selectedReasoning
    })

    // 初始模型无 reasoningLevels，不展示推理选择器
    expect(host.querySelector('.u-ai-model-picker__trigger')?.textContent).toContain('GPT-4o')
    expect(host.querySelector('.u-ai-reasoning-picker__trigger')).toBeFalsy()

    // 切换模型至 o3-mini
    host.querySelector<HTMLElement>('.u-ai-model-picker__trigger')!.click()
    await vi.waitFor(() => {
      expect(document.body.querySelector('.u-ai-model-picker__panel')).toBeTruthy()
    })
    const modelOptions = [
      ...document.body.querySelectorAll<HTMLElement>('.u-ai-model-picker__panel [role="option"]')
    ]
    modelOptions[1]!.click()
    await nextTick()

    expect(selectedModel.value).toBe('o3-mini')
    expect(selectedReasoning.value).toBe('medium')

    // 推理选择器出现并切换到 high
    const reasoningTrigger = host.querySelector<HTMLElement>('.u-ai-reasoning-picker__trigger')
    expect(reasoningTrigger?.textContent).toContain('中')
    reasoningTrigger!.click()
    await vi.waitFor(() => {
      expect(document.body.querySelector('.u-ai-reasoning-picker__panel')).toBeTruthy()
    })
    const levelOptions = [
      ...document.body.querySelectorAll<HTMLElement>('.u-ai-reasoning-picker__option')
    ]
    levelOptions[2]!.click()
    await nextTick()
    expect(selectedReasoning.value).toBe('high')

    chat.value?.send('测模型参数')
    await vi.waitFor(() => {
      expect(requests).toHaveLength(1)
    })
    expect(requests[0]?.model).toBe('o3-mini')
    expect(requests[0]?.reasoningLevel).toBe('high')
    unmount()

    // 未传 models prop 时自动回落至 OpenAITransport.models
    const openaiTransport = createOpenAITransport({
      providers: [
        {
          id: 'openai',
          endpoint: 'https://api.example.com/v1',
          models: [
            {
              id: 'gpt-5',
              label: 'GPT-5',
              defaultReasoningLevel: 'medium',
              reasoningLevels: [
                { value: 'low', label: '低' },
                { value: 'medium', label: '中' }
              ]
            },
            { id: 'gpt-4.1', label: 'GPT-4.1' }
          ]
        }
      ]
    })

    const fallbackMount = mountAiChat({ transport: openaiTransport })
    await nextTick()
    expect(fallbackMount.host.querySelector('.u-ai-model-picker__trigger')?.textContent).toContain(
      'GPT-5'
    )
    expect(
      fallbackMount.host.querySelector('.u-ai-reasoning-picker__trigger')?.textContent
    ).toContain('中')
  })

  it('clearable 控制清除入口显隐，清除会话会中止运行并重置消息与队列', async () => {
    const hiddenMount = mountAiChat({ transport: () => {}, clearable: false })
    expect(hiddenMount.host.querySelector('.u-ai-chat__clear')).toBeFalsy()
    hiddenMount.unmount()

    let aborted = false
    const gate = createDeferred()
    const transport: ChatTransport = async (req, handlers) => {
      req.signal.addEventListener('abort', () => {
        aborted = true
        gate.resolve()
      })
      handlers.onTextDelta('正在生成...')
      handlers.onUsage?.({ promptTokens: 100, completionTokens: 50, totalTokens: 150 })
      await gate.promise
    }

    const messages = ref<ChatMessage[]>([])
    const { host, chat } = mountAiChat({ transport, messages, welcome: '重新开始' })

    const clearBtn = host.querySelector<HTMLButtonElement>('.u-ai-chat__clear')!
    expect(clearBtn.disabled).toBe(true)

    chat.value?.send('第一条')
    chat.value?.send('排队消息')
    await vi.waitFor(() => {
      expect(clearBtn.disabled).toBe(false)
      expect(chat.value?.queue.length).toBe(1)
    })

    chat.value?.clear()
    await vi.waitFor(() => {
      expect(aborted).toBe(true)
      expect(messages.value).toHaveLength(0)
      expect(chat.value?.queue.length).toBe(0)
      expect(chat.value?.tokenUsage).toBeNull()
      expect(host.querySelector('.u-ai-message-list__welcome-item')?.textContent).toContain(
        '重新开始'
      )
    })
  })

  it('支持 regenerate 与用户气泡 editAndResend 截断重发', async () => {
    let callCount = 0
    const receivedPrompts: string[] = []
    const transport: ChatTransport = (req, handlers) => {
      callCount++
      const lastUser = [...req.messages].reverse().find((m) => m.role === 'user')
      receivedPrompts.push(lastUser?.role === 'user' ? lastUser.content : '')
      handlers.onTextDelta(`回复#${callCount}:${receivedPrompts.at(-1)}`)
    }

    const messages = ref<ChatMessage[]>([])
    const { host, chat } = mountAiChat({ transport, messages })

    chat.value?.send('问题一')
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-md')?.textContent).toContain('回复#1:问题一')
    })

    // 点击重新生成按钮
    const regenBtn = host.querySelector<HTMLButtonElement>(
      '.u-ai-bubble__actions button[title="重新生成"]'
    )!
    click(regenBtn)
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-md')?.textContent).toContain('回复#2:问题一')
    })

    // 继续发第二轮，等待落定后编辑第一条用户消息，验证截断后续历史并重发
    chat.value?.send('问题二')
    await vi.waitFor(() => {
      expect(messages.value).toHaveLength(4)
      expect((messages.value[3] as ChatAssistantMessage).status).toBe('done')
      expect(host.querySelectorAll('.u-ai-bubble__edit-btn').length).toBeGreaterThan(0)
    })

    const firstEditBtn = host.querySelectorAll<HTMLButtonElement>('.u-ai-bubble__edit-btn')[0]!
    firstEditBtn.click()
    await nextTick()

    const editInput = host.querySelector<HTMLTextAreaElement>('.u-ai-bubble__edit-input')!
    editInput.value = '问题一（已修改）'
    editInput.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()

    const resendBtn = [
      ...host.querySelectorAll<HTMLButtonElement>('.u-ai-bubble__edit-actions button')
    ].find((b) => b.textContent?.includes('重发'))!
    resendBtn.click()

    await vi.waitFor(() => {
      expect(messages.value).toHaveLength(2)
      expect(host.querySelector('.u-ai-md')?.textContent).toContain('回复#4:问题一（已修改）')
    })
  })

  it('请求失败时展示错误提示、触发 error 事件并暴露 chat.error', async () => {
    const onError = vi.fn()
    const transport: ChatTransport = (_req, handlers) => {
      handlers.onError?.(new Error('模型网关超时'))
    }

    const { host, chat } = mountAiChat({ transport, onError })
    chat.value?.send('触发错误')

    await vi.waitFor(() => {
      expect(host.querySelector('[role="alert"]')?.textContent).toContain('模型网关超时')
    })
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: '模型网关超时' }))
    expect(chat.value?.error?.message).toBe('模型网关超时')
  })

  it('队列支持排队自动接续、插队立即开始与取回编辑保留附件', async () => {
    const firstGate = createDeferred()
    const sentRecords: Array<{ content: string; attachments?: ChatAttachment[] }> = []

    const transport: ChatTransport = async (req, handlers) => {
      const lastUser = [...req.messages].reverse().find((m) => m.role === 'user')
      if (lastUser?.role === 'user') {
        sentRecords.push({ content: lastUser.content, attachments: lastUser.attachments })
      }
      if (sentRecords.length === 1) {
        handlers.onTextDelta('第一轮进行中')
        await firstGate.promise
        if (req.signal.aborted) return
      }
      handlers.onTextDelta(`完成:${lastUser?.role === 'user' ? lastUser.content : ''}`)
    }

    const { host, chat } = mountAiChat({ transport })

    chat.value?.send('第一轮')
    await vi.waitFor(() => {
      expect(sentRecords).toHaveLength(1)
    })

    const imgAttachment: ChatAttachment = {
      id: 'att-1',
      name: 'diagram.png',
      mimeType: 'image/png',
      size: 1024,
      dataUrl: 'data:image/png;base64,AAAA'
    }

    // 入队两条消息（首条携带附件）
    chat.value?.send('排队一', [imgAttachment])
    chat.value?.send('排队二')
    await vi.waitFor(() => {
      expect(host.querySelectorAll('.u-ai-message-queue__item')).toHaveLength(2)
    })
    expect(host.querySelector('.u-ai-message-queue__attachments-label')?.textContent).toContain(
      'diagram.png'
    )

    // 点击首条队列项的「编辑」按钮取回输入框，修改文字后重新提交，验证插回原位且保留附件
    const editBtn = host.querySelector<HTMLButtonElement>(
      '.u-ai-message-queue__item button[aria-label="取回输入框编辑"]'
    )!
    editBtn.click()
    await nextTick()

    const textarea = host.querySelector<HTMLTextAreaElement>('.u-ai-composer__input')!
    expect(textarea.value).toBe('排队一')
    expect(host.querySelector('.u-ai-composer__attachments')).toBeTruthy()

    await submitComposer(host, '排队一（已修改）')

    await vi.waitFor(() => {
      const items = [...host.querySelectorAll('.u-ai-message-queue__item')]
      expect(items).toHaveLength(2)
      expect(items[0]?.querySelector('.u-ai-message-queue__text')?.textContent).toBe(
        '排队一（已修改）'
      )
      expect(
        items[0]?.querySelector('.u-ai-message-queue__attachments-label')?.textContent
      ).toContain('diagram.png')
      expect(items[1]?.querySelector('.u-ai-message-queue__text')?.textContent).toBe('排队二')
    })

    // 点击第二条「立即开始」插队执行，中断第一轮
    const startNowBtns = host.querySelectorAll<HTMLButtonElement>(
      '.u-ai-message-queue__item button[aria-label="立即开始"]'
    )
    startNowBtns[1]!.click()
    firstGate.resolve()

    await vi.waitFor(() => {
      expect(sentRecords.map((r) => r.content)).toEqual(['第一轮', '排队二', '排队一（已修改）'])
    })
    // 验证编辑过的排队一最终发送时附件完整保留
    expect(sentRecords[2]?.attachments).toHaveLength(1)
    expect(sentRecords[2]?.attachments?.[0]?.name).toBe('diagram.png')
  })

  it('toolbar-left 与 toolbar-right 插槽透传至输入区并可调用作用域 addAttachments', async () => {
    const receivedAttachments: ChatAttachment[][] = []
    const transport: ChatTransport = (req, handlers) => {
      const lastUser = [...req.messages].reverse().find((m) => m.role === 'user')
      if (lastUser?.role === 'user') {
        receivedAttachments.push(lastUser.attachments ?? [])
      }
      handlers.onTextDelta('已收到附件')
    }

    const { host } = mountAiChat({
      transport,
      slots: {
        'toolbar-left': ({ addAttachments, disabled }) =>
          h(
            'button',
            {
              type: 'button',
              class: 'custom-left-btn',
              disabled,
              onClick: () =>
                addAttachments([
                  {
                    id: 'injected',
                    name: 'spec.md',
                    mimeType: 'text/markdown',
                    size: 128,
                    dataUrl: '',
                    textContent: '# Spec'
                  }
                ])
            },
            '注入附件'
          ),
        'toolbar-right': ({ disabled }) =>
          h('span', { class: 'custom-right-slot', 'data-disabled': String(disabled) }, '右侧扩展')
      }
    })

    expect(host.querySelector('.u-ai-composer__toolbar-left .custom-left-btn')).toBeTruthy()
    expect(
      host.querySelector('.u-ai-composer__toolbar-right .custom-right-slot')?.textContent
    ).toBe('右侧扩展')

    host.querySelector<HTMLButtonElement>('.custom-left-btn')!.click()
    await nextTick()
    expect(host.querySelector('.u-ai-composer__attachments')?.textContent).toContain('spec.md')

    await submitComposer(host, '请审阅')
    await vi.waitFor(() => {
      expect(receivedAttachments).toHaveLength(1)
    })
    expect(receivedAttachments[0]?.[0]?.name).toBe('spec.md')
  })
})
