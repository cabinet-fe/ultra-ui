// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, ref } from 'vue'

import { UAiComposer } from '..'
import type { ChatAttachment } from '../../../chat/types'
import type { AiComposerExposed, AiComposerProps } from '../../../types'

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

function mountComposer(
  props: AiComposerProps & Record<string, unknown> = {},
  slots?: Record<string, (scope: any) => any>
) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const composerRef = ref<AiComposerExposed>()

  const app = createApp({
    render() {
      return h(UAiComposer, { ref: composerRef, ...props }, slots)
    }
  })
  app.mount(host)

  return {
    host,
    composer: composerRef,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

const sampleAttachments: ChatAttachment[] = [
  {
    id: 'att-1',
    name: 'pic.png',
    mimeType: 'image/png',
    size: 120,
    dataUrl: 'data:image/png;base64,AAA'
  },
  {
    id: 'att-2',
    name: 'readme.md',
    mimeType: 'text/markdown',
    size: 64,
    dataUrl: '',
    textContent: '# hi'
  }
]

describe('UAiComposer', () => {
  it('无 DI 独立挂载无 Vue warning，且默认无清除按钮、上下文拾取器、模型选择器与用量环', () => {
    const { host, unmount } = mountComposer()

    expect(host.querySelector('.u-ai-composer')).toBeTruthy()
    const textarea = host.querySelector<HTMLTextAreaElement>('textarea.u-ai-composer__input')!
    expect(textarea).toBeTruthy()
    expect(textarea.getAttribute('aria-label')).toBeTruthy()
    expect(host.querySelector('.u-ai-chat__clear')).toBeFalsy()
    expect(host.querySelector('.u-ai-context-picker')).toBeFalsy()
    expect(host.querySelector('.u-ai-model-picker')).toBeFalsy()
    expect(host.querySelector('.u-ai-context-usage')).toBeFalsy()

    const vueWarnings = warnSpy.mock.calls.filter((args) =>
      args.some((arg) => typeof arg === 'string' && arg.includes('[Vue warn]'))
    )
    expect(vueWarnings).toEqual([])
    unmount()
  })

  it('支持自定义 #header、#attachments、#toolbar-left(含 addFiles)、#toolbar-right 与 #action 插槽', async () => {
    const onSend = vi.fn()
    const onAbort = vi.fn()
    let leftScopeAddFiles: ((files: File[]) => Promise<void>) | undefined
    const { host, unmount } = mountComposer(
      { modelValue: '草稿', attachments: [...sampleAttachments], onSend, onAbort },
      {
        header: () => h('div', { class: 'custom-header' }, '头部提示'),
        attachments: (scope) =>
          h(
            'div',
            { class: 'custom-attachments' },
            scope.attachments.map((att: ChatAttachment, idx: number) =>
              h(
                'button',
                { type: 'button', class: `custom-att-${idx}`, onClick: () => scope.remove(idx) },
                att.name
              )
            )
          ),
        'toolbar-left': (scope) => {
          leftScopeAddFiles = scope.addFiles
          return h(
            'button',
            {
              type: 'button',
              class: 'custom-left',
              onClick: () =>
                scope.addAttachments([
                  { name: 'extra.txt', mimeType: 'text/plain', size: 10, dataUrl: '' }
                ])
            },
            `left:${String(scope.disabled)}`
          )
        },
        'toolbar-right': (scope) =>
          h('span', { class: 'custom-right' }, `right:${String(scope.disabled)}`),
        action: (scope) =>
          h(
            'button',
            { type: 'button', class: 'custom-action', onClick: scope.send },
            `send:${String(scope.hasContent)}`
          )
      }
    )

    expect(typeof leftScopeAddFiles).toBe('function')
    expect(host.querySelector('.custom-header')?.textContent).toBe('头部提示')
    expect(host.querySelector('.custom-attachments')).toBeTruthy()
    expect(host.querySelector('.u-ai-composer__attachments')).toBeFalsy()
    expect(host.querySelector('.custom-left')?.textContent).toBe('left:false')
    expect(host.querySelector('.custom-right')?.textContent).toBe('right:false')
    expect(host.querySelector('.custom-action')?.textContent).toBe('send:true')

    host.querySelector<HTMLElement>('.custom-action')!.click()
    await nextTick()
    expect(onSend).toHaveBeenCalledWith('草稿', sampleAttachments)
    unmount()
  })

  it('支持自定义 #toolbar 整体替换默认工具栏并传入完整作用域', async () => {
    const onSend = vi.fn()
    const onAbort = vi.fn()
    const { host, unmount } = mountComposer(
      { modelValue: 'hello', running: true, onSend, onAbort },
      {
        toolbar: (scope) =>
          h('div', { class: 'custom-toolbar' }, [
            h(
              'button',
              { type: 'button', class: 'tb-send', onClick: scope.send },
              `has:${String(scope.hasContent)}|stop:${String(scope.showStop)}`
            ),
            h('button', { type: 'button', class: 'tb-abort', onClick: scope.abort }, '中止')
          ])
      }
    )

    expect(host.querySelector('.u-ai-composer__toolbar-left')).toBeFalsy()
    expect(host.querySelector('.u-ai-composer__toolbar-right')).toBeFalsy()
    expect(host.querySelector('.tb-send')?.textContent).toBe('has:true|stop:false')

    host.querySelector<HTMLElement>('.tb-abort')!.click()
    expect(onAbort).toHaveBeenCalledTimes(1)
    host.querySelector<HTMLElement>('.tb-send')!.click()
    expect(onSend).toHaveBeenCalledWith('hello', [])
    unmount()
  })

  it('非受控与受控 v-model / v-model:attachments 均可正常读写与清空', async () => {
    // 非受控模式
    const uncontrolledSend = vi.fn()
    const u = mountComposer({ onSend: uncontrolledSend })
    const textarea = u.host.querySelector<HTMLTextAreaElement>('textarea.u-ai-composer__input')!
    textarea.value = '非受控消息'
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
    u.composer.value?.addAttachments([sampleAttachments[1]!])
    await nextTick()

    expect(u.composer.value?.getContent()).toBe('非受控消息')
    expect(u.host.querySelectorAll('.u-ai-attachments__item')).toHaveLength(1)

    textarea.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    )
    await nextTick()
    expect(uncontrolledSend).toHaveBeenCalledWith('非受控消息', [sampleAttachments[1]])
    expect(textarea.value).toBe('')
    expect(u.host.querySelectorAll('.u-ai-attachments__item')).toHaveLength(0)
    u.unmount()

    // 受控模式
    const text = ref('初始内容')
    const atts = ref<ChatAttachment[]>([...sampleAttachments])
    const controlledSend = vi.fn()
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp({
      render() {
        return h(UAiComposer, {
          modelValue: text.value,
          attachments: atts.value,
          'onUpdate:modelValue': (v: string) => {
            text.value = v
          },
          'onUpdate:attachments': (v: ChatAttachment[]) => {
            atts.value = v
          },
          onSend: controlledSend
        })
      }
    })
    app.mount(host)
    await nextTick()

    const cTextarea = host.querySelector<HTMLTextAreaElement>('textarea.u-ai-composer__input')!
    expect(cTextarea.value).toBe('初始内容')
    expect(host.querySelectorAll('.u-ai-attachments__item')).toHaveLength(2)

    // 移除首项附件
    host.querySelector<HTMLElement>('.u-ai-attachments__remove')!.click()
    await nextTick()
    expect(atts.value).toHaveLength(1)

    cTextarea.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    )
    await nextTick()
    expect(controlledSend).toHaveBeenCalledWith('初始内容', [sampleAttachments[1]])
    expect(text.value).toBe('')
    expect(atts.value).toEqual([])

    app.unmount()
    host.remove()
  })

  it('粘贴支持图片与任意文件，allowPasteImage: false 仅阻止图片粘贴', async () => {
    const createPasteEvent = (files: File[], viaFilesOnly = false) => {
      const evt = new Event('paste', { bubbles: true, cancelable: true })
      Object.defineProperty(evt, 'clipboardData', {
        value: {
          items: viaFilesOnly
            ? []
            : files.map((file) => ({ kind: 'file', type: file.type, getAsFile: () => file })),
          files: viaFilesOnly ? files : [],
          getData: () => ''
        }
      })
      return evt
    }
    const imgFile = new File([new Uint8Array([137, 80, 78, 71])], 'paste.png', {
      type: 'image/png'
    })
    const docFile = new File(['hello world'], 'notes.txt', { type: 'text/plain' })

    // 允许粘贴图片及任意文件（默认 allowPasteImage: true）
    const enabled = mountComposer()
    const t1 = enabled.host.querySelector<HTMLTextAreaElement>('textarea.u-ai-composer__input')!
    const paste1 = createPasteEvent([imgFile])
    t1.dispatchEvent(paste1)
    expect(paste1.defaultPrevented).toBe(true)
    await vi.waitFor(() => {
      expect(enabled.host.querySelectorAll('.u-ai-attachments__item.is-image')).toHaveLength(1)
    })

    // 通过 clipboardData.files 粘贴非图片文件
    const pasteDoc = createPasteEvent([docFile], true)
    t1.dispatchEvent(pasteDoc)
    expect(pasteDoc.defaultPrevented).toBe(true)
    await vi.waitFor(() => {
      expect(enabled.host.querySelectorAll('.u-ai-attachments__item.is-file')).toHaveLength(1)
    })
    enabled.unmount()

    // 禁用粘贴图片
    const disabledImg = mountComposer({ allowPasteImage: false })
    const t2 = disabledImg.host.querySelector<HTMLTextAreaElement>('textarea.u-ai-composer__input')!
    const paste2 = createPasteEvent([imgFile])
    t2.dispatchEvent(paste2)
    await nextTick()
    expect(paste2.defaultPrevented).toBe(false)
    expect(disabledImg.host.querySelectorAll('.u-ai-attachments__item')).toHaveLength(0)
    disabledImg.unmount()
  })

  it('支持 droppable 拖拽上传文件并展示拖拽蒙层', async () => {
    const { host, unmount } = mountComposer({ droppable: true })
    const root = host.querySelector<HTMLElement>('.u-ai-composer')!
    const file = new File(['abc'], 'drop.md', { type: 'text/markdown' })

    const dragEnter = new Event('dragenter', { bubbles: true, cancelable: true })
    Object.defineProperty(dragEnter, 'dataTransfer', {
      value: { types: ['Files'], files: [file], dropEffect: 'none' }
    })
    root.dispatchEvent(dragEnter)
    await nextTick()
    expect(root.classList.contains('is-dragging')).toBe(true)
    expect(host.querySelector('.u-ai-composer__drop-overlay')?.textContent).toContain(
      '松开以上传附件'
    )

    const dropEvt = new Event('drop', { bubbles: true, cancelable: true })
    Object.defineProperty(dropEvt, 'dataTransfer', { value: { types: ['Files'], files: [file] } })
    root.dispatchEvent(dropEvt)
    await nextTick()
    expect(root.classList.contains('is-dragging')).toBe(false)
    await vi.waitFor(() => {
      expect(host.querySelector('.u-ai-attachments__name')?.textContent).toBe('drop.md')
    })
    unmount()
  })

  it('支持 enterBehavior="mod-enter"：普通 Enter 不发送，Ctrl/Cmd+Enter 发送', async () => {
    const onSend = vi.fn()
    const { host, unmount } = mountComposer({ enterBehavior: 'mod-enter', onSend })
    const textarea = host.querySelector<HTMLTextAreaElement>('textarea.u-ai-composer__input')!

    textarea.value = '多行文本'
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()

    const plainEnter = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true
    })
    textarea.dispatchEvent(plainEnter)
    await nextTick()
    expect(onSend).not.toHaveBeenCalled()
    expect(plainEnter.defaultPrevented).toBe(false)

    const modEnter = new KeyboardEvent('keydown', {
      key: 'Enter',
      ctrlKey: true,
      bubbles: true,
      cancelable: true
    })
    textarea.dispatchEvent(modEnter)
    await nextTick()
    expect(modEnter.defaultPrevented).toBe(true)
    expect(onSend).toHaveBeenCalledWith('多行文本', [])
    unmount()
  })

  it('IME 组合态（compositionstart/end 与 isComposing）回车不发送，Shift+Enter 不发送', async () => {
    const onSend = vi.fn()
    const { host, unmount } = mountComposer({ onSend })
    const textarea = host.querySelector<HTMLTextAreaElement>('textarea.u-ai-composer__input')!

    textarea.value = '输入中'
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()

    const composingEvt = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true
    })
    Object.defineProperty(composingEvt, 'isComposing', { value: true })
    textarea.dispatchEvent(composingEvt)
    await nextTick()
    expect(onSend).not.toHaveBeenCalled()
    expect(composingEvt.defaultPrevented).toBe(false)

    // compositionstart 到 compositionend 期间的回车也不发送
    textarea.dispatchEvent(new Event('compositionstart', { bubbles: true }))
    textarea.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    )
    await nextTick()
    expect(onSend).not.toHaveBeenCalled()
    textarea.dispatchEvent(new Event('compositionend', { bubbles: true }))

    const shiftEnter = new KeyboardEvent('keydown', {
      key: 'Enter',
      shiftKey: true,
      bubbles: true,
      cancelable: true
    })
    textarea.dispatchEvent(shiftEnter)
    await nextTick()
    expect(onSend).not.toHaveBeenCalled()

    textarea.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    )
    await nextTick()
    expect(onSend).toHaveBeenCalledWith('输入中', [])
    unmount()
  })

  it('disabled 与 running 状态控制：禁用态阻断交互，运行中空输入停止、有内容入队', async () => {
    const onSend = vi.fn()
    const onAbort = vi.fn()

    // running 状态
    const runningMount = mountComposer({ running: true, onSend, onAbort })
    const stopBtn = runningMount.host.querySelector<HTMLElement>('.u-ai-composer__stop')
    expect(stopBtn).toBeTruthy()
    const stopButtonEl = stopBtn!.closest('button')!
    expect(stopButtonEl.getAttribute('aria-label')).toBe('停止生成')
    stopButtonEl.click()
    expect(onAbort).toHaveBeenCalledTimes(1)

    const rTextarea = runningMount.host.querySelector<HTMLTextAreaElement>(
      'textarea.u-ai-composer__input'
    )!
    rTextarea.value = '排队任务'
    rTextarea.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()

    expect(runningMount.host.querySelector('.u-ai-composer__stop')).toBeFalsy()
    const sendBtn = runningMount.host.querySelector<HTMLButtonElement>(
      '.u-ai-composer__toolbar-right > .u-button'
    )!
    expect(sendBtn.title).toBe('加入待发送队列')
    expect(sendBtn.getAttribute('aria-label')).toBe('加入待发送队列')
    sendBtn.click()
    await nextTick()
    expect(onSend).toHaveBeenCalledWith('排队任务', [])
    runningMount.unmount()

    // disabled 状态
    onSend.mockClear()
    onAbort.mockClear()
    const disabledMount = mountComposer({
      disabled: true,
      modelValue: '不可发送',
      attachments: [...sampleAttachments],
      onSend,
      onAbort
    })
    expect(disabledMount.host.querySelector('.u-ai-composer.is-disabled')).toBeTruthy()
    const dTextarea = disabledMount.host.querySelector<HTMLTextAreaElement>(
      'textarea.u-ai-composer__input'
    )!
    expect(dTextarea.disabled).toBe(true)
    expect(disabledMount.host.querySelector('.u-ai-attachments__remove')).toBeFalsy()
    dTextarea.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    )
    expect(onSend).not.toHaveBeenCalled()
    disabledMount.unmount()
  })

  it('expose 方法：setContent / getContent / focus / addAttachments / addFiles 并触发 attachment-error 与代次防幽灵插入', async () => {
    const onAttachmentError = vi.fn()
    const { host, composer, unmount } = mountComposer({ maxAttachmentSize: 50, onAttachmentError })
    const textarea = host.querySelector<HTMLTextAreaElement>('textarea.u-ai-composer__input')!

    composer.value?.setContent('通过 expose 设置')
    await nextTick()
    expect(composer.value?.getContent()).toBe('通过 expose 设置')
    expect(textarea.value).toBe('通过 expose 设置')

    textarea.blur()
    composer.value?.focus()
    expect(document.activeElement).toBe(textarea)

    composer.value?.addAttachments([sampleAttachments[0]!])
    await nextTick()
    expect(host.querySelectorAll('.u-ai-attachments__item')).toHaveLength(1)

    const smallFile = new File(['hello'], 'small.txt', { type: 'text/plain' })
    const largeFile = new File(['x'.repeat(100)], 'large.txt', { type: 'text/plain' })
    await composer.value?.addFiles([smallFile, largeFile])
    await nextTick()

    const names = [...host.querySelectorAll('.u-ai-attachments__name')].map((el) => el.textContent)
    expect(names).toEqual(['small.txt'])
    expect(onAttachmentError).toHaveBeenCalledTimes(1)
    expect(onAttachmentError.mock.calls[0]?.[0]).toBeInstanceOf(Error)
    expect(onAttachmentError.mock.calls[0]?.[1]).toBe(largeFile)

    // 读取期间用户发送清空：旧代次读取结果被丢弃，不幽灵插入
    let resolveSlow!: (buf: ArrayBuffer) => void
    const slowFile = new File(['slow'], 'slow.txt', { type: 'text/plain' })
    vi.spyOn(slowFile, 'slice').mockReturnValue({
      arrayBuffer: () =>
        new Promise<ArrayBuffer>((resolve) => {
          resolveSlow = resolve
        })
    } as unknown as Blob)

    const pendingRead = composer.value!.addFiles([slowFile])
    textarea.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    )
    await nextTick()
    resolveSlow(new TextEncoder().encode('slow').buffer)
    await pendingRead
    await nextTick()
    expect(host.querySelectorAll('.u-ai-attachments__item')).toHaveLength(0)

    unmount()
  })

  it('resolveAttachment 接管文件时跳过默认读取并透传失败事件', async () => {
    const onAttachmentError = vi.fn()
    const resolveAttachment = vi.fn(async (file: File) => {
      if (file.name.endsWith('.csv')) {
        return {
          name: file.name,
          mimeType: file.type,
          size: file.size,
          dataUrl: '',
          textContent: 'summary-only'
        }
      }
      if (file.name.endsWith('.xlsx')) {
        throw new Error('bad workbook')
      }
      return undefined
    })

    const { composer, host, unmount } = mountComposer({ resolveAttachment, onAttachmentError })

    const csvFile = new File(['col1,col2\n1,2'], 'report.csv', { type: 'text/csv' })
    const badFile = new File(['x'], 'bad.xlsx', { type: 'application/octet-stream' })
    await composer.value!.addFiles([csvFile, badFile])
    await nextTick()

    expect(resolveAttachment).toHaveBeenCalledTimes(2)
    expect(host.querySelectorAll('.u-ai-attachments__item')).toHaveLength(1)
    expect(host.querySelector('.u-ai-attachments__item')?.textContent).toContain('report.csv')
    expect(onAttachmentError).toHaveBeenCalledTimes(1)
    expect(onAttachmentError.mock.calls[0]?.[0]).toBeInstanceOf(Error)
    expect(onAttachmentError.mock.calls[0]?.[1]).toBe(badFile)
    unmount()
  })

  it('点击图片附件派发 preview-image 事件', async () => {
    const onPreviewImage = vi.fn()
    const { host, unmount } = mountComposer({
      attachments: [sampleAttachments[0]!],
      onPreviewImage
    })

    host.querySelector<HTMLElement>('.u-ai-attachments__image')!.click()
    await nextTick()
    expect(onPreviewImage).toHaveBeenCalledWith(sampleAttachments[0]!.dataUrl, 'pic.png')
    unmount()
  })
})
