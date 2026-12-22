// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick } from 'vue'

import { UAiBubble } from '..'
import type { ChatAssistantMessage, ChatMessage, ChatUserMessage } from '../../../chat/types'
import type { AiBubbleProps } from '../../../types'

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
  vi.unstubAllGlobals()
})

function assistantMsg(
  id: string,
  text: string,
  extra: Partial<Omit<ChatAssistantMessage, 'id' | 'role' | 'parts'>> = {}
): ChatAssistantMessage {
  return {
    id,
    role: 'assistant',
    parts: text ? [{ type: 'text', id: `${id}-t`, text }] : [],
    status: 'done',
    ...extra
  }
}

function mountBubble(
  props: AiBubbleProps & Record<string, unknown>,
  slots?: Record<string, (scope: any) => any>
) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render: () => h(UAiBubble, props, slots) })
  app.mount(host)

  return {
    host,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('UAiBubble', () => {
  it('用户消息复用 UAiAttachments，点击图片派发 preview-image，支持 editable 内联编辑', async () => {
    const onPreviewImage = vi.fn()
    const onEdit = vi.fn()
    const userMsg: ChatUserMessage = {
      id: 'u1',
      role: 'user',
      content: '帮我看下这张图',
      attachments: [
        {
          name: 'screen.png',
          mimeType: 'image/png',
          size: 100,
          dataUrl: 'data:image/png;base64,BBB'
        },
        { name: 'log.txt', mimeType: 'text/plain', size: 20, dataUrl: '' }
      ]
    }
    const { host, unmount } = mountBubble({
      message: userMsg,
      editable: true,
      onPreviewImage,
      onEdit
    })

    expect(host.querySelector('.u-ai-bubble--user')).toBeTruthy()
    expect(host.querySelector('.u-ai-bubble__text')?.textContent).toBe('帮我看下这张图')
    expect(host.querySelector('.u-ai-bubble__attachments.u-ai-attachments--default')).toBeTruthy()
    expect(host.querySelectorAll('.u-ai-attachments__item')).toHaveLength(2)

    host.querySelector<HTMLElement>('.u-ai-bubble__attachments .u-ai-attachments__image')!.click()
    expect(onPreviewImage).toHaveBeenCalledWith('data:image/png;base64,BBB', 'screen.png')

    // 点击编辑按钮进入内联编辑态
    host.querySelector<HTMLButtonElement>('.u-ai-bubble__edit-btn')!.click()
    await nextTick()
    const textarea = host.querySelector<HTMLTextAreaElement>('.u-ai-bubble__edit-input')!
    expect(textarea.value).toBe('帮我看下这张图')

    // 修改后提交触发 edit 事件
    textarea.value = '帮我重新分析这张图'
    textarea.dispatchEvent(new Event('input'))
    await nextTick()
    const submitBtn = [
      ...host.querySelectorAll<HTMLButtonElement>('.u-ai-bubble__edit-actions button')
    ].find((btn) => btn.textContent?.includes('重发'))!
    submitBtn.click()
    await nextTick()
    expect(onEdit).toHaveBeenCalledWith('帮我重新分析这张图', userMsg.attachments)
    expect(host.querySelector('.u-ai-bubble__editor')).toBeFalsy()
    unmount()
  })

  it('assistant 消息渲染 AiMarkdown、具体错误信息及 #default / #actions / #actions-append 插槽', () => {
    const errMsg = assistantMsg('a1', '部分输出', { status: 'error', error: '网络超时' })
    const m1 = mountBubble({
      message: errMsg,
      isLast: true,
      rendererProps: {
        renderer: {
          paragraph: (node, ctx) => h('p', { class: 'custom-p' }, ctx.render(node.children))
        }
      }
    })
    expect(m1.host.querySelector('.u-ai-md')?.textContent).toBe('部分输出')
    expect(m1.host.querySelector('.u-ai-md p.custom-p')?.textContent).toBe('部分输出')
    expect(m1.host.querySelector('.u-ai-bubble__status')?.textContent?.trim()).toBe('网络超时')
    m1.unmount()

    // error 字段缺省时回落「生成出错」
    const defaultErr = mountBubble({
      message: assistantMsg('a1b', '', { status: 'error' }),
      isLast: true
    })
    expect(defaultErr.host.querySelector('.u-ai-bubble__status')?.textContent?.trim()).toBe(
      '生成出错'
    )
    defaultErr.unmount()

    const abortedMsg = assistantMsg('a2', '', { status: 'aborted' })
    const m2 = mountBubble({ message: abortedMsg, isLast: true })
    expect(m2.host.querySelector('.u-ai-bubble__status')?.textContent?.trim()).toBe('已停止生成')
    m2.unmount()

    const customMsg = assistantMsg('a3', '原始文本', { status: 'streaming' })
    const m3 = mountBubble(
      { message: customMsg, showActions: true, durationMs: 3000 },
      {
        default: (scope) =>
          h(
            'div',
            { class: 'custom-body' },
            `${scope.content}|streaming:${String(scope.streaming)}`
          ),
        actions: (scope) =>
          h(
            'div',
            { class: 'custom-actions' },
            `dur:${scope.durationMs}|copy:${String(scope.canCopy)}`
          )
      }
    )
    expect(m3.host.querySelector('.u-ai-md')).toBeFalsy()
    expect(m3.host.querySelector('.custom-body')?.textContent).toBe('原始文本|streaming:true')
    expect(m3.host.querySelector('.custom-actions')?.textContent).toBe('dur:3000|copy:true')
    m3.unmount()

    // #actions-append 追加到默认操作区末尾
    const m4 = mountBubble(
      { message: assistantMsg('a4', '回答内容'), isLast: true },
      { 'actions-append': () => h('span', { class: 'extra-action' }, '点赞') }
    )
    expect(m4.host.querySelector('.extra-action')?.textContent).toBe('点赞')
    expect(m4.host.querySelector('[title="复制"]')).toBeTruthy()
    m4.unmount()
  })

  it('assistant 正文中的 Markdown 图片点击触发 preview-image', () => {
    const onPreviewImage = vi.fn()
    const msg = assistantMsg('a-img', '![说明](https://example.com/a.png)')
    const { host, unmount } = mountBubble({ message: msg, onPreviewImage })

    const img = host.querySelector<HTMLImageElement>('.u-ai-md img.u-ai-md__image')
    expect(img).toBeTruthy()
    expect(img?.getAttribute('src')).toBe('https://example.com/a.png')
    expect(img?.getAttribute('alt')).toBe('说明')
    img!.click()
    expect(onPreviewImage).toHaveBeenCalledWith('https://example.com/a.png', '说明')
    unmount()
  })

  it('历史回答 hover 显复制、末条常显操作区，showActions 与 showRegenerate 精确控制', () => {
    const doneMsg: ChatMessage = assistantMsg('a1', '完成', { durationMs: 2500 })

    // 历史回答：带 is-hover-only，仅显示复制不显示重新生成
    const nonLast = mountBubble({ message: doneMsg, isLast: false })
    const nonLastActions = nonLast.host.querySelector('.u-ai-bubble__actions')!
    expect(nonLastActions).toBeTruthy()
    expect(nonLastActions.classList.contains('is-hover-only')).toBe(true)
    expect(nonLast.host.querySelector('[title="复制"]')).toBeTruthy()
    expect(nonLast.host.querySelector('[title="重新生成"]')).toBeFalsy()
    nonLast.unmount()

    // 强制 showActions: true 即使非最后一条也常显
    const forcedShow = mountBubble({ message: doneMsg, isLast: false, showActions: true })
    expect(
      forcedShow.host.querySelector('.u-ai-bubble__actions')?.classList.contains('is-hover-only')
    ).toBe(false)
    forcedShow.unmount()

    // 强制 showActions: false 即使最后一条也隐藏
    const forcedHide = mountBubble({ message: doneMsg, isLast: true, showActions: false })
    expect(forcedHide.host.querySelector('.u-ai-bubble__actions')).toBeFalsy()
    forcedHide.unmount()

    // showRegenerate: false 隐藏重新生成按钮，展示 durationMs
    const noRegen = mountBubble({ message: doneMsg, isLast: true, showRegenerate: false })
    expect(noRegen.host.querySelector('.u-ai-bubble__duration')?.textContent?.trim()).toBe(
      '用时 3s'
    )
    expect(noRegen.host.querySelector('[title="复制"]')).toBeTruthy()
    expect(noRegen.host.querySelector('[title="重新生成"]')).toBeFalsy()
    noRegen.unmount()
  })

  it('点击复制写入剪贴板并触发 copy，点击重新生成触发 regenerate', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })

    const onCopy = vi.fn()
    const onRegenerate = vi.fn()
    const msg = assistantMsg('a1', '  待复制文本  ')
    const { host, unmount } = mountBubble({ message: msg, isLast: true, onCopy, onRegenerate })

    const copyBtn = host.querySelector<HTMLButtonElement>('[title="复制"]')!
    copyBtn.click()
    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('待复制文本')
      expect(onCopy).toHaveBeenCalledWith('待复制文本')
    })
    await nextTick()
    expect(copyBtn.getAttribute('title')).toBe('已复制')

    host.querySelector<HTMLButtonElement>('[title="重新生成"]')!.click()
    expect(onRegenerate).toHaveBeenCalledTimes(1)
    unmount()
  })
})
