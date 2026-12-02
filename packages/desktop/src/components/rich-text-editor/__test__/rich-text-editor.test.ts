// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, defineComponent, h, nextTick, ref } from 'vue'

import { URichTextEditor } from '..'

function mountEditor(props: Record<string, unknown> = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const model = ref('')

  const app = createApp(
    defineComponent({
      setup() {
        return () =>
          h(URichTextEditor, {
            modelValue: model.value,
            'onUpdate:modelValue': (v: string) => (model.value = v),
            ...props
          })
      }
    })
  )
  app.mount(host)
  return { app, host, model }
}

function toolbarButton(host: HTMLElement, title: string): HTMLButtonElement {
  const button = [...host.querySelectorAll('button')].find(
    (el) => el.getAttribute('title') === title
  )
  if (!(button instanceof HTMLButtonElement)) throw new Error(`未找到工具栏按钮：${title}`)
  return button
}

function editorRoot(host: HTMLElement): HTMLElement {
  const el = host.querySelector('.u-rich-text-editor__editable')
  if (!(el instanceof HTMLElement)) throw new Error('未渲染编辑区')
  return el
}

const placeholderOf = (host: HTMLElement) => host.querySelector('.u-rich-text-editor__placeholder')

function panelButton(text: string): HTMLButtonElement {
  const button = [
    ...document.querySelectorAll<HTMLButtonElement>('.u-rich-text-editor__link-btn')
  ].find((el) => el.textContent?.trim() === text)
  if (!button) throw new Error(`未找到弹层按钮：${text}`)
  return button
}

describe('URichTextEditor', () => {
  it('未配置 image 时不渲染图片按钮', async () => {
    const { app, host } = mountEditor()
    await nextTick()
    expect(host.querySelector('[title="插入图片"]')).toBeNull()
    expect(host.querySelector('input[type="file"]')).toBeNull()
    app.unmount()
  })

  it('image: true 但没有 upload / base64 时仍不提供图片入口', async () => {
    const { app, host } = mountEditor({ image: true })
    await nextTick()
    expect(host.querySelector('[title="插入图片"]')).toBeNull()
    expect(host.querySelector('input[type="file"]')).toBeNull()
    app.unmount()
  })

  it('配置 upload 后出现图片按钮与文件输入', async () => {
    const { app, host } = mountEditor({ image: { upload: async () => 'https://cdn/a.png' } })
    await nextTick()
    expect(host.querySelector('[title="插入图片"]')).not.toBeNull()
    expect(host.querySelector('input[type="file"]')).not.toBeNull()
    app.unmount()
  })

  it('插入空列表后占位文本消失（不再与列表项重叠）', async () => {
    const { app, host } = mountEditor({ placeholder: '请输入内容' })
    await nextTick()

    expect(placeholderOf(host)?.textContent?.trim()).toBe('请输入内容')

    // 空段落上点无序列表：内容是空列表，占位文本此前因「文本内容 trim 为空」而赖着不走
    toolbarButton(host, '无序列表').click()
    await nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(editorRoot(host).querySelector('ul')).not.toBeNull()
    expect(placeholderOf(host)).toBeNull()
    app.unmount()
  })

  it('链接按钮打开自定义弹层，不再调用原生 prompt', async () => {
    const { app, host } = mountEditor()
    await nextTick()

    let promptCalled = false
    window.prompt = () => {
      promptCalled = true
      return null
    }

    toolbarButton(host, '插入链接').click()
    await nextTick()

    const panel = document.querySelector('.u-rich-text-editor__link-panel')
    expect(panel).not.toBeNull()
    expect(panel?.querySelector('#u-rte-link-url')).not.toBeNull()
    expect(panel?.querySelector('#u-rte-link-text')).not.toBeNull()
    expect(promptCalled).toBe(false)
    app.unmount()
  })

  it('链接弹层确认后写入 <a>，可再次打开编辑与移除', async () => {
    const { app, host, model } = mountEditor()
    await nextTick()

    toolbarButton(host, '插入链接').click()
    await nextTick()

    const urlInput = document.querySelector<HTMLInputElement>('#u-rte-link-url')!
    const textInput = document.querySelector<HTMLInputElement>('#u-rte-link-text')!
    urlInput.value = 'example.com'
    urlInput.dispatchEvent(new Event('input'))
    textInput.value = '示例站'
    textInput.dispatchEvent(new Event('input'))
    await nextTick()

    panelButton('确定').click()
    await nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    const anchor = editorRoot(host).querySelector('a')
    expect(anchor?.getAttribute('href')).toBe('https://example.com')
    expect(anchor?.textContent).toBe('示例站')
    expect(anchor?.getAttribute('target')).toBe('_blank')
    expect(anchor?.getAttribute('rel')).toBe('noopener noreferrer')
    expect(model.value).toContain('href="https://example.com"')

    // 光标落进链接后按钮变成「编辑链接」，弹层回显原地址且不再询问显示文字
    toolbarButton(host, '编辑链接').click()
    await nextTick()

    expect(document.querySelector<HTMLInputElement>('#u-rte-link-url')!.value).toBe(
      'https://example.com'
    )
    expect(document.querySelector('#u-rte-link-text')).toBeNull()

    panelButton('移除链接').click()
    await nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(editorRoot(host).querySelector('a')).toBeNull()
    app.unmount()
  })

  it('readonly 时点击链接以新窗口打开，不整页跳转', async () => {
    const html = '<p><a href="https://example.com/x" class="u-rte-link">示例</a></p>'
    const { app, host } = mountEditor({ modelValue: html, readonly: true })
    await nextTick()

    const anchor = editorRoot(host).querySelector('a')!
    expect(anchor).not.toBeNull()

    const opened: string[] = []
    window.open = ((url: string) => {
      opened.push(url)
      return null
    }) as typeof window.open

    anchor.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    await nextTick()

    expect(opened).toEqual(['https://example.com/x'])
    app.unmount()
  })

  it('编辑态点击链接同样新窗口打开，不整页跳转', async () => {
    const html = '<p><a href="https://example.com/x" class="u-rte-link">示例</a></p>'
    const { app, host } = mountEditor({ modelValue: html })
    await nextTick()

    const anchor = editorRoot(host).querySelector('a')!
    const opened: string[] = []
    window.open = ((url: string) => {
      opened.push(url)
      return null
    }) as typeof window.open

    const event = new MouseEvent('click', { bubbles: true, cancelable: true })
    anchor.dispatchEvent(event)
    await nextTick()

    expect(opened).toEqual(['https://example.com/x'])
    expect(event.defaultPrevented).toBe(true)
    app.unmount()
  })

  it('拖选链接文字不触发打开新窗口', async () => {
    const html = '<p><a href="https://example.com/x" class="u-rte-link">示例文字</a></p>'
    const { app, host } = mountEditor({ modelValue: html })
    await nextTick()

    const anchor = editorRoot(host).querySelector('a')!
    const opened: string[] = []
    window.open = ((url: string) => {
      opened.push(url)
      return null
    }) as typeof window.open

    // 模拟拖选：在 (10,10) 按下，拖到 (80,10) 松手，浏览器随后补发落点一致的 click
    anchor.dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: 10, clientY: 10 })
    )
    const click = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      clientX: 80,
      clientY: 10,
      detail: 1
    })
    anchor.dispatchEvent(click)
    await nextTick()

    // 拖选用途：不打开新窗口，但也要阻止整页导航
    expect(opened).toEqual([])
    expect(click.defaultPrevented).toBe(true)
    app.unmount()
  })

  it('原地点击（按下与点击同点）仍然打开链接', async () => {
    const html = '<p><a href="https://example.com/x" class="u-rte-link">示例文字</a></p>'
    const { app, host } = mountEditor({ modelValue: html })
    await nextTick()

    const anchor = editorRoot(host).querySelector('a')!
    const opened: string[] = []
    window.open = ((url: string) => {
      opened.push(url)
      return null
    }) as typeof window.open

    anchor.dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: 10, clientY: 10 })
    )
    const click = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      clientX: 11,
      clientY: 10,
      detail: 1
    })
    anchor.dispatchEvent(click)
    await nextTick()

    expect(opened).toEqual(['https://example.com/x'])
    expect(click.defaultPrevented).toBe(true)
    app.unmount()
  })
})
