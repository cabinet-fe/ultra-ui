// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { defineComponent, h, nextTick, ref } from 'vue'

import {
  defineTool,
  type ChatAssistantMessage,
  type ChatAttachment,
  type ChatMessage,
  type ChatTransport
} from '../../../chat/types'
import { cleanupMountedChats, createDeferred, mountAiChat } from './_helpers'

afterEach(() => {
  cleanupMountedChats()
  vi.unstubAllGlobals()
})

function installMockResizeObserver() {
  const listeners = new Map<Element, Set<ResizeObserverCallback>>()

  class MockResizeObserver implements ResizeObserver {
    private cb: ResizeObserverCallback
    private targets = new Set<Element>()

    constructor(cb: ResizeObserverCallback) {
      this.cb = cb
    }

    observe(target: Element) {
      this.targets.add(target)
      let set = listeners.get(target)
      if (!set) {
        set = new Set()
        listeners.set(target, set)
      }
      set.add(this.cb)
    }

    unobserve(target: Element) {
      this.targets.delete(target)
      listeners.get(target)?.delete(this.cb)
    }

    disconnect() {
      for (const target of this.targets) {
        listeners.get(target)?.delete(this.cb)
      }
      this.targets.clear()
    }
  }

  vi.stubGlobal('ResizeObserver', MockResizeObserver)

  return {
    async emitResize(target: Element, inlineSize: number) {
      const cbs = listeners.get(target)
      if (!cbs) return
      const entry = {
        target,
        borderBoxSize: [{ inlineSize, blockSize: 600 }],
        contentBoxSize: [{ inlineSize, blockSize: 600 }],
        contentRect: {
          width: inlineSize,
          height: 600,
          top: 0,
          left: 0,
          bottom: 600,
          right: inlineSize,
          x: 0,
          y: 0,
          toJSON: () => ({})
        },
        devicePixelContentBoxSize: []
      } as unknown as ResizeObserverEntry

      for (const cb of Array.from(cbs)) {
        cb([entry], {} as ResizeObserver)
      }
      await nextTick()
      await nextTick()
    }
  }
}

async function makeScrollable(host: HTMLElement) {
  const container = host.querySelector<HTMLElement>(
    '.u-ai-message-list__scroll .u-scroll__container'
  )!
  Object.defineProperty(container, 'scrollHeight', { value: 2000, configurable: true })
  Object.defineProperty(container, 'clientHeight', { value: 600, configurable: true })
  container.dispatchEvent(new Event('scroll'))
  await nextTick()
  await nextTick()
}

describe('UAiChat Layout & Exposed API', () => {
  it('窄容器（< 680px）切换抽屉模式并隐藏轮次导航，恢复宽容器后切回分栏并恢复导航', async () => {
    const ro = installMockResizeObserver()

    const panelTool = defineTool({
      name: 'docPanel',
      label: '文档面板',
      description: '文档',
      parameters: {},
      renderTo: 'panel',
      render: defineComponent({
        setup: () => () => h('div', { class: 'doc-panel-content' }, '侧栏文档')
      }),
      execute: () => ({ ok: true })
    })

    let turn = 0
    const transport: ChatTransport = (_req, handlers) => {
      turn++
      if (turn === 1) {
        handlers.onToolCall?.({ id: 'panel-1', name: 'docPanel', arguments: '{}' })
        return
      }
      handlers.onTextDelta(`回答 #${turn}`)
    }

    const { host, chat } = mountAiChat({ transport, tools: [panelTool] })
    const root = host.querySelector<HTMLElement>('.u-ai-chat')!

    // 构造 3 轮对话使导航满足展示门槛并开启侧边面板
    chat.value?.send('第一轮')
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-side-panel')).toBeTruthy()
    })
    chat.value?.send('第二轮')
    chat.value?.send('第三轮')
    await vi.waitFor(() => {
      expect(host.querySelectorAll('[data-turn]')).toHaveLength(3)
    })
    await makeScrollable(host)

    // 宽容器（960px）：非窄容器，分栏双列且存在拖拽手柄，显示轮次导航
    await ro.emitResize(root, 960)
    expect(root.classList.contains('is-narrow')).toBe(false)
    expect(host.querySelector('.u-layout__resizer')).toBeTruthy()
    await vi.waitFor(() => {
      expect(host.querySelectorAll('.u-ai-session-nav__tick')).toHaveLength(3)
    })

    // 窄容器（560px < 680px）：根节点带 is-narrow，面板降级为抽屉（无分栏拖拽手柄），隐藏导航
    await ro.emitResize(root, 560)
    expect(root.classList.contains('is-narrow')).toBe(true)
    expect(host.querySelector('.u-ai-side-panel')).toBeTruthy()
    expect(host.querySelector('.u-layout__resizer')).toBeFalsy()
    expect(host.querySelector('.u-ai-session-nav')).toBeFalsy()

    // 恢复宽容器（880px >= 680px）：重新进入分栏态并恢复导航
    await ro.emitResize(root, 880)
    expect(root.classList.contains('is-narrow')).toBe(false)
    expect(host.querySelector('.u-layout__resizer')).toBeTruthy()
    await makeScrollable(host)
    await vi.waitFor(() => {
      expect(host.querySelectorAll('.u-ai-session-nav__tick')).toHaveLength(3)
    })
  })

  it('点击用户图片附件与回复 Markdown 图片均打开 UImagePreviewer 预览弹窗并可关闭', async () => {
    const transport: ChatTransport = (_req, handlers) => {
      handlers.onTextDelta('请查看图表：\n\n![架构图](https://example.com/arch.png)')
    }

    const { host, chat } = mountAiChat({ transport })
    const imgAttachment: ChatAttachment = {
      id: 'img-1',
      name: 'photo.png',
      mimeType: 'image/png',
      size: 2048,
      dataUrl: 'data:image/png;base64,iVBORw0KGgo='
    }

    chat.value?.send('看看这张图', [imgAttachment])
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-bubble--user img')).toBeTruthy()
      expect(host.querySelector('.u-ai-md img')).toBeTruthy()
    })

    // 1. 点击用户气泡内图片附件打开预览弹窗
    host.querySelector<HTMLElement>('.u-ai-bubble--user img')!.click()
    await vi.waitFor(() => {
      const previewImg = document.body.querySelector<HTMLImageElement>('.u-image-previewer img')
      expect(previewImg).toBeTruthy()
      expect(previewImg?.getAttribute('src')).toBe('data:image/png;base64,iVBORw0KGgo=')
      expect(previewImg?.getAttribute('alt')).toBe('photo.png')
    })

    document.body.querySelector<HTMLElement>('.u-image-previewer [aria-label="关闭"]')!.click()
    await vi.waitFor(() => {
      expect(document.body.querySelector('.u-image-previewer')).toBeNull()
    })

    // 2. 点击助手 Markdown 回复内图片打开预览弹窗
    host.querySelector<HTMLElement>('.u-ai-md img')!.click()
    await vi.waitFor(() => {
      const previewImg = document.body.querySelector<HTMLImageElement>('.u-image-previewer img')
      expect(previewImg).toBeTruthy()
      expect(previewImg?.getAttribute('src')).toBe('https://example.com/arch.png')
      expect(previewImg?.getAttribute('alt')).toBe('架构图')
    })

    document.body.querySelector<HTMLElement>('.u-image-previewer [aria-label="关闭"]')!.click()
    await vi.waitFor(() => {
      expect(document.body.querySelector('.u-image-previewer')).toBeNull()
    })
  })

  it('defineExpose 暴露的方法与状态可编程完整驱动会话生命周期', async () => {
    const confirmTool = defineTool({
      name: 'approveAction',
      label: '敏感动作',
      description: '审批测试',
      parameters: {},
      needsConfirm: true,
      execute: () => 'approved-result'
    })

    const holdGate = createDeferred()
    let round = 0
    const transport: ChatTransport = async (req, handlers) => {
      round++
      const lastUser = [...req.messages].reverse().find((m) => m.role === 'user')
      const prompt = lastUser?.role === 'user' ? lastUser.content : ''

      if (prompt === 'hold') {
        handlers.onTextDelta('挂起中')
        await holdGate.promise
        return
      }
      if (prompt === 'need-approval') {
        const hasToolDone = req.messages.some(
          (m) =>
            m.role === 'assistant' &&
            m.parts.some((p) => p.type === 'tool' && p.toolCall.status === 'success')
        )
        if (!hasToolDone) {
          handlers.onToolCall?.({ id: 'exp-call', name: 'approveAction', arguments: '{}' })
          return
        }
        handlers.onTextDelta('审批已完成')
        return
      }
      handlers.onTextDelta(`echo#${round}:${prompt}`)
    }

    const messages = ref<ChatMessage[]>([])
    const { chat } = mountAiChat({ transport, tools: [confirmTool], messages })

    // 1. send
    chat.value!.send('hello')
    await vi.waitFor(() => {
      expect(messages.value).toHaveLength(2)
      expect((messages.value[1] as ChatAssistantMessage).status).toBe('done')
    })
    const firstUserId = messages.value[0]!.id

    // 2. regenerate
    chat.value!.regenerate()
    await vi.waitFor(() => {
      const assistant = messages.value[1] as ChatAssistantMessage
      expect(assistant.status).toBe('done')
      expect(assistant.parts[0]?.type === 'text' && assistant.parts[0].text).toBe('echo#2:hello')
    })

    // 3. editAndResend
    chat.value!.editAndResend(firstUserId, 'edited')
    await vi.waitFor(() => {
      const assistant = messages.value[1] as ChatAssistantMessage
      expect(assistant.status).toBe('done')
      expect(assistant.parts[0]?.type === 'text' && assistant.parts[0].text).toBe('echo#3:edited')
    })

    // 4. enqueue（含 beforeId 插入）+ abort
    chat.value!.send('hold')
    await vi.waitFor(() => {
      expect(messages.value).toHaveLength(4)
    })
    const qTail = chat.value!.enqueue('tail')
    const qHead = chat.value!.enqueue('head', undefined, qTail.id)
    expect(chat.value!.queue.map((q) => q.content)).toEqual(['head', 'tail'])

    chat.value!.removeQueued(qHead.id)
    expect(chat.value!.queue.map((q) => q.content)).toEqual(['tail'])

    chat.value!.abort()
    holdGate.resolve()
    await vi.waitFor(() => {
      expect((messages.value[3] as ChatAssistantMessage).status).toBe('aborted')
    })

    // 5. clear
    chat.value!.clear()
    await nextTick()
    expect(messages.value).toHaveLength(0)
    expect(chat.value!.queue).toHaveLength(0)

    // 6. respondInteraction
    chat.value!.send('need-approval')
    await vi.waitFor(() => {
      expect(chat.value!.pendingInteractions).toHaveLength(1)
    })
    const interactionId = chat.value!.pendingInteractions[0]!.id
    chat.value!.respondInteraction(interactionId, true)

    await vi.waitFor(() => {
      expect(chat.value!.pendingInteractions).toHaveLength(0)
      const assistant = messages.value[1] as ChatAssistantMessage
      expect(assistant.status).toBe('done')
      expect(assistant.parts.some((p) => p.type === 'text' && p.text === '审批已完成')).toBe(true)
    })
  })
})
