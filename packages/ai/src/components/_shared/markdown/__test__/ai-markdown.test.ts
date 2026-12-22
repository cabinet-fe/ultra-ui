// @vitest-environment happy-dom

import { html as htmlExt } from 'smooth-mark'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, ref } from 'vue'

import { AiMarkdown } from '..'
import type { AiMarkdownOptions } from '../../../../types/ai-markdown'
import { sanitizeUrl } from '../renderers'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function mountMarkdown(initial: {
  content: string
  final?: boolean
  options?: AiMarkdownOptions
  onPreviewImage?: (src: string, alt?: string) => void
}) {
  const content = ref(initial.content)
  const final = ref(initial.final ?? true)
  const options = ref<AiMarkdownOptions | undefined>(initial.options)
  const host = document.createElement('div')
  document.body.appendChild(host)

  const app = createApp({
    render: () =>
      h(AiMarkdown, {
        content: content.value,
        final: final.value,
        options: options.value,
        onPreviewImage: initial.onPreviewImage
      })
  })
  app.mount(host)

  return {
    host,
    content,
    final,
    options,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('sanitizeUrl', () => {
  it('放行相对路径与安全协议，拦截危险协议与控制字符绕过', () => {
    expect(sanitizeUrl('/docs/guide')).toBe('/docs/guide')
    expect(sanitizeUrl('./a:b')).toBe('./a:b')
    expect(sanitizeUrl('../a:b')).toBe('../a:b')
    expect(sanitizeUrl('#sec:1')).toBe('#sec:1')
    expect(sanitizeUrl('?q=a:b')).toBe('?q=a:b')
    expect(sanitizeUrl('path/to/file')).toBe('path/to/file')
    expect(sanitizeUrl('https://example.com')).toBe('https://example.com')
    expect(sanitizeUrl('http://example.com')).toBe('http://example.com')
    expect(sanitizeUrl('mailto:user@example.com')).toBe('mailto:user@example.com')
    expect(sanitizeUrl('tel:+123456789')).toBe('tel:+123456789')

    expect(sanitizeUrl('javascript:alert(1)')).toBeNull()
    expect(sanitizeUrl('  JaVa\tScRiPt:alert(1)')).toBeNull()
    expect(sanitizeUrl('\u0000javascript:alert(1)')).toBeNull()
    expect(sanitizeUrl('vbscript:msgbox(1)')).toBeNull()
    expect(sanitizeUrl('data:text/html,<script>alert(1)</script>')).toBeNull()
    expect(sanitizeUrl('data:image/png;base64,AAA')).toBeNull()
    expect(sanitizeUrl('data:image/png;base64,AAA', true)).toBe('data:image/png;base64,AAA')
    expect(sanitizeUrl('data:image/svg+xml;base64,AAA', true)).toBeNull()
    expect(sanitizeUrl('DATA:IMAGE/SVG+XML,<svg>', true)).toBeNull()
  })
})

describe('AiMarkdown', () => {
  it('渲染基础语法：标题、段落、粗体/斜体/删除线、行内代码、硬换行、分隔线、引用', () => {
    const md = [
      '# 一级标题',
      '',
      '正文包含 **粗体**、*斜体*、~~删除线~~ 与 `code`  ',
      '第二行',
      '',
      '---',
      '',
      '> 引用段落'
    ].join('\n')

    const { host, unmount } = mountMarkdown({ content: md })

    expect(host.querySelector('.u-ai-md')).toBeTruthy()
    expect(host.querySelector('h1.u-ai-md__h1')?.textContent).toBe('一级标题')
    expect(host.querySelector('strong')?.textContent).toBe('粗体')
    expect(host.querySelector('em')?.textContent).toBe('斜体')
    expect(host.querySelector('del')?.textContent).toBe('删除线')
    expect(host.querySelector('code.u-ai-md__inline-code')?.textContent).toBe('code')
    expect(host.querySelector('br')).toBeTruthy()
    expect(host.querySelector('hr.u-ai-md__hr')).toBeTruthy()
    expect(host.querySelector('blockquote.u-ai-md__blockquote')?.textContent).toContain('引用段落')

    unmount()
  })

  it('渲染 GFM：表格（含对齐与 th/td）、有序/无序与任务列表、自动链接', () => {
    const md = [
      '| 左对齐 | 居中 | 右对齐 |',
      '| :-- | :--: | --: |',
      '| a | b | c |',
      '',
      '3. 第三项',
      '4. 第四项',
      '',
      '- [x] 已完成',
      '- [ ] 未完成',
      '',
      '访问 <https://example.com> 或 https://example.org'
    ].join('\n')

    const { host, unmount } = mountMarkdown({ content: md })

    expect(host.querySelector('.u-ai-md__table-wrap table.u-ai-md__table')).toBeTruthy()
    const ths = [...host.querySelectorAll('thead th')]
    expect(ths).toHaveLength(3)
    expect(ths.map((el) => el.style.textAlign)).toEqual(['left', 'center', 'right'])

    const tds = [...host.querySelectorAll('tbody td')]
    expect(tds.map((el) => el.textContent)).toEqual(['a', 'b', 'c'])
    expect(tds.map((el) => el.style.textAlign)).toEqual(['left', 'center', 'right'])

    const ol = host.querySelector('ol.u-ai-md__list')
    expect(ol?.getAttribute('start')).toBe('3')

    const tasks = [
      ...host.querySelectorAll('li.u-ai-md__list-item.is-task .u-ai-md__task-box[role="checkbox"]')
    ]
    expect(tasks).toHaveLength(2)
    expect(tasks[0]!.getAttribute('aria-checked')).toBe('true')
    expect(tasks[0]!.getAttribute('aria-disabled')).toBe('true')
    expect(tasks[0]!.closest('li')?.classList.contains('is-checked')).toBe(true)
    expect(tasks[1]!.getAttribute('aria-checked')).toBe('false')
    expect(tasks[1]!.closest('li')?.classList.contains('is-checked')).toBe(false)

    const links = [...host.querySelectorAll('a.u-ai-md__link')]
    expect(links.map((el) => el.getAttribute('href'))).toEqual([
      'https://example.com',
      'https://example.org'
    ])

    unmount()
  })

  it('渲染代码块并支持复制按钮调用剪贴板', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })

    const md = '```ts title="demo"\nconst x = 1\n```'
    const { host, unmount } = mountMarkdown({ content: md })

    expect(host.querySelector('.u-ai-md__code-lang')?.textContent).toBe('ts')
    expect(host.querySelector('.u-ai-md__code-pre code')?.textContent).toBe('const x = 1\n')

    const copyBtn = host.querySelector<HTMLButtonElement>('.u-ai-md__code-copy')!
    copyBtn.click()
    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('const x = 1\n')
    })
    await nextTick()
    expect(copyBtn.classList.contains('is-copied')).toBe(true)
    expect(copyBtn.getAttribute('title')).toBe('已复制')

    unmount()
  })

  it('代码块支持行数徽标、软换行切换与长代码折叠/展开', async () => {
    const singleLine = mountMarkdown({ content: '```js\nconst a = 1\n```' })
    expect(singleLine.host.querySelector('.u-ai-md__code-lines')).toBeNull()
    expect(singleLine.host.querySelector('[aria-expanded]')).toBeNull()
    singleLine.unmount()

    const lines = Array.from({ length: 18 }, (_, i) => `const line${i + 1} = ${i + 1}`).join('\n')
    const { host, unmount } = mountMarkdown({ content: `\`\`\`ts\n${lines}\n\`\`\`` })

    const block = host.querySelector('.u-ai-md__code-block')!
    expect(host.querySelector('.u-ai-md__code-lines')?.textContent).toBe('18 行')

    const wrapBtn = host.querySelector<HTMLButtonElement>('button[aria-pressed]')!
    expect(block.classList.contains('is-wrapped')).toBe(false)
    wrapBtn.click()
    await nextTick()
    expect(block.classList.contains('is-wrapped')).toBe(true)
    expect(wrapBtn.getAttribute('aria-pressed')).toBe('true')

    const collapseBtn = host.querySelector<HTMLButtonElement>('button[aria-expanded]')!
    expect(block.classList.contains('is-collapsed')).toBe(false)
    collapseBtn.click()
    await nextTick()
    expect(block.classList.contains('is-collapsed')).toBe(true)
    expect(collapseBtn.getAttribute('aria-expanded')).toBe('false')

    const expandBtn = host.querySelector<HTMLButtonElement>('.u-ai-md__code-expand')!
    expandBtn.click()
    await nextTick()
    expect(block.classList.contains('is-collapsed')).toBe(false)
    expect(collapseBtn.getAttribute('aria-expanded')).toBe('true')

    unmount()
  })

  it('表格复制按钮将内容转为标准 GFM Markdown 表格写入剪贴板', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })

    const md = [
      '| 姓名 | 状态 | 分数 |',
      '| :--- | :---: | ---: |',
      '| **Alice** | `a \\| b` | 95 |',
      '| [Bob](https://example.com) | *ok* | 88 |'
    ].join('\n')
    const { host, unmount } = mountMarkdown({ content: md })

    const copyBtn = host.querySelector<HTMLButtonElement>('.u-ai-md__table-copy')!
    copyBtn.click()
    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        [
          '| 姓名 | 状态 | 分数 |',
          '| :--- | :---: | ---: |',
          '| **Alice** | `a \\| b` | 95 |',
          '| [Bob](https://example.com) | *ok* | 88 |'
        ].join('\n')
      )
    })
    await nextTick()
    expect(copyBtn.classList.contains('is-copied')).toBe(true)

    unmount()
  })

  it('校验链接与图片协议、支持 openLinksInNewTab 与 preview-image', () => {
    const onPreviewImage = vi.fn()
    const md = [
      '[安全外链](https://example.com)',
      '[恶意链接](javascript:alert(1))',
      '[VB链接](vbscript:msgbox(1))',
      '[HTML数据](data:text/html,<script>alert(1)</script>)',
      '',
      '![PNG图](data:image/png;base64,AAA)',
      '![SVG图](data:image/svg+xml;base64,BBB)'
    ].join('\n')

    const m1 = mountMarkdown({ content: md, onPreviewImage })
    const safeLink = m1.host.querySelector('a.u-ai-md__link')!
    expect(safeLink.getAttribute('href')).toBe('https://example.com')
    expect(safeLink.getAttribute('target')).toBe('_blank')
    expect(safeLink.getAttribute('rel')).toBe('noopener noreferrer')
    expect(m1.host.querySelectorAll('a')).toHaveLength(1)

    const imgs = [...m1.host.querySelectorAll('img.u-ai-md__image')]
    expect(imgs).toHaveLength(1)
    expect(imgs[0]!.getAttribute('src')).toBe('data:image/png;base64,AAA')
    expect(imgs[0]!.getAttribute('alt')).toBe('PNG图')
    ;(imgs[0] as HTMLElement).click()
    expect(onPreviewImage).toHaveBeenCalledWith('data:image/png;base64,AAA', 'PNG图')
    expect(m1.host.textContent).toContain('SVG图')
    m1.unmount()

    const m2 = mountMarkdown({
      content: '[链接](https://example.com)',
      options: { openLinksInNewTab: false }
    })
    const link = m2.host.querySelector('a.u-ai-md__link')!
    expect(link.getAttribute('target')).toBeNull()
    expect(link.getAttribute('rel')).toBeNull()
    m2.unmount()
  })

  it('渲染 math、admonition 容器，并安全转义原始 HTML（即使启用 html()）', () => {
    const md = [
      '行内公式 $E = mc^2$',
      '',
      '$$',
      'a^2 + b^2 = c^2',
      '$$',
      '',
      '::: tip 小贴士',
      '提示内容',
      ':::',
      '',
      '::: warning',
      '警告内容',
      ':::',
      '',
      '<script>window.__xss = 1</script>',
      '',
      '文本 <img src=x onerror="window.__xss=2"> 结束'
    ].join('\n')

    const { host, unmount } = mountMarkdown({ content: md, options: { extensions: [htmlExt()] } })

    // 显式只传 htmlExt() 时：脚本与 img 均不得作为真实 DOM 元素注入
    expect(host.querySelector('script')).toBeNull()
    expect(host.querySelector('img')).toBeNull()
    expect(host.querySelector('.u-ai-md__html-block')?.textContent).toContain('<script>')
    expect(host.querySelector('.u-ai-md__html-inline')?.textContent).toContain('<img')
    unmount()

    const m2 = mountMarkdown({ content: md })
    expect(m2.host.querySelector('.u-ai-md__math-inline')?.textContent).toBe('E = mc^2')
    expect(m2.host.querySelector('.u-ai-md__math-block')?.textContent).toContain('a^2 + b^2 = c^2')

    const tip = m2.host.querySelector('.u-ai-md__container--tip')
    expect(tip?.querySelector('.u-ai-md__container-title')?.textContent).toBe('小贴士')
    expect(tip?.querySelector('.u-ai-md__container-body')?.textContent).toContain('提示内容')

    const warning = m2.host.querySelector('.u-ai-md__container--warning')
    expect(warning?.querySelector('.u-ai-md__container-title')?.textContent).toBe('注意')
    expect(warning?.querySelector('.u-ai-md__container-body')?.textContent).toContain('警告内容')

    expect(m2.host.querySelector('script')).toBeNull()
    expect(m2.host.querySelector('img')).toBeNull()
    m2.unmount()
  })

  it('流式渲染保持闭合块 DOM 引用稳定、支持未闭合乐观闭合、重置与转终态', async () => {
    const { host, content, final, unmount } = mountMarkdown({
      content: '第一段\n\n第二段',
      final: false
    })

    const firstParaBefore = host.querySelector('p.u-ai-md__paragraph')!
    expect(firstParaBefore.textContent).toBe('第一段')

    // 追加未闭合加粗语法
    content.value = '第一段\n\n第二段 **加粗中'
    await nextTick()

    const firstParaAfter = host.querySelector('p.u-ai-md__paragraph')!
    expect(firstParaAfter).toBe(firstParaBefore)
    expect(host.querySelector('strong')?.textContent).toBe('加粗中')

    // 缩减/重置内容
    content.value = '全新内容'
    await nextTick()
    expect(host.querySelectorAll('p.u-ai-md__paragraph')).toHaveLength(1)
    expect(host.querySelector('p.u-ai-md__paragraph')?.textContent).toBe('全新内容')

    // 切换到 final: true
    final.value = true
    await nextTick()
    expect(host.querySelector('p.u-ai-md__paragraph')?.textContent).toBe('全新内容')

    unmount()
  })

  it('流式动画门控：历史消息无动画，流式消息结束后保留 animated 类', async () => {
    const history = mountMarkdown({ content: '历史消息', final: true })
    const historyRoot = history.host.querySelector('.u-ai-md')!
    expect(historyRoot.classList.contains('is-animated')).toBe(false)
    expect(historyRoot.classList.contains('is-streaming')).toBe(false)

    // 复用实例切为流式后开启动画门控
    history.final.value = false
    await nextTick()
    expect(historyRoot.classList.contains('is-animated')).toBe(true)
    expect(historyRoot.classList.contains('is-streaming')).toBe(true)
    history.unmount()

    const stream = mountMarkdown({ content: '流式消息', final: false })
    const streamRoot = stream.host.querySelector('.u-ai-md')!
    expect(streamRoot.classList.contains('is-animated')).toBe(true)
    expect(streamRoot.classList.contains('is-streaming')).toBe(true)

    stream.final.value = true
    await nextTick()
    expect(streamRoot.classList.contains('is-animated')).toBe(true)
    expect(streamRoot.classList.contains('is-streaming')).toBe(false)
    stream.unmount()
  })

  it('支持自定义 renderer、fallback、extensions 与 decodeEntity', () => {
    const { host, unmount } = mountMarkdown({
      content: '段落 &custom;',
      options: {
        decodeEntity: (name) => (name === 'custom' ? '解码值' : null),
        renderer: {
          paragraph: (node, context) =>
            h('div', { class: 'custom-para' }, context.render(node.children))
        }
      }
    })

    expect(host.querySelector('.custom-para')?.textContent).toBe('段落 解码值')
    unmount()

    const m2 = mountMarkdown({
      content: '回落测试',
      options: {
        renderer: { paragraph: undefined },
        fallback: (node) => h('span', { class: 'fallback-node' }, `fb:${node.type}`)
      }
    })
    expect(m2.host.querySelector('.fallback-node')?.textContent).toBe('fb:paragraph')
    m2.unmount()

    const m3 = mountMarkdown({ content: '~~不当删除线~~', options: { extensions: [] } })
    expect(m3.host.querySelector('del')).toBeNull()
    expect(m3.host.textContent).toBe('~~不当删除线~~')
    m3.unmount()

    // tableCell 显式置为 undefined 时仍需走 fallback 分发
    const m4 = mountMarkdown({
      content: '| 列 |\n| --- |\n| 值 |',
      options: {
        renderer: { tableCell: undefined },
        fallback: (node) => h('td', { class: 'fb-cell' }, `fb:${node.type}`)
      }
    })
    expect(m4.host.querySelectorAll('.fb-cell').length).toBe(2)
    expect(m4.host.querySelector('.fb-cell')?.textContent).toBe('fb:tableCell')
    m4.unmount()

    // 编码变体 svg data URI 必须被白名单拦截
    const m5 = mountMarkdown({ content: '![svg](data:image/svg%2bxml;base64,PHN2Zz4=)' })
    expect(m5.host.querySelector('img')).toBeNull()
    m5.unmount()
  })
})
