// @vitest-environment happy-dom

import { html as htmlExt, type TableNode } from 'smooth-mark'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, ref } from 'vue'

import { AiMarkdown, DEFAULT_EXTENSIONS, sanitizeUrl, serializeTableMarkdown } from '..'
import type { AiMarkdownOptions } from '../../../../types/ai-markdown'

afterEach(() => {
  vi.useRealTimers()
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

describe('sanitizeUrl & serializeTableMarkdown', () => {
  it('放行相对路径与安全协议，拦截危险协议与控制字符绕过', () => {
    expect(DEFAULT_EXTENSIONS.length).toBe(3)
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

  it('serializeTableMarkdown 正确处理含反引号的 codeSpan 与无 headerRow 表格', () => {
    const tableWithBackticks: TableNode = {
      id: 1,
      version: 1,
      closed: true,
      type: 'table',
      align: ['left'],
      children: [
        {
          id: 2,
          version: 1,
          closed: true,
          type: 'tableRow',
          header: true,
          children: [
            {
              id: 3,
              version: 1,
              closed: true,
              type: 'tableCell',
              align: 'left',
              children: [{ id: 4, version: 1, closed: true, type: 'text', value: '示例' }]
            }
          ]
        },
        {
          id: 5,
          version: 1,
          closed: true,
          type: 'tableRow',
          header: false,
          children: [
            {
              id: 6,
              version: 1,
              closed: true,
              type: 'tableCell',
              align: 'left',
              children: [{ id: 7, version: 1, closed: true, type: 'codeSpan', value: '`a`' }]
            }
          ]
        }
      ]
    }
    expect(serializeTableMarkdown(tableWithBackticks)).toBe(
      ['| 示例 |', '| :--- |', '| `` `a` `` |'].join('\n')
    )

    const headerless: TableNode = {
      ...tableWithBackticks,
      children: [tableWithBackticks.children[1]!]
    }
    expect(serializeTableMarkdown(headerless)).toBe('| `` `a` `` |')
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
      '   1. 嵌套子项',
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

    const ols = [...host.querySelectorAll<HTMLOListElement>('ol.u-ai-md__list')]
    expect(ols[0]?.getAttribute('start')).toBe('3')
    expect(ols[0]?.style.getPropertyValue('--u-ai-md-start')).toBe('2')
    expect(ols[1]?.getAttribute('start')).toBeNull()
    expect(ols[1]?.style.getPropertyValue('--u-ai-md-start')).toBe('0')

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

  it('渲染代码块：解析 lang/title、复制按钮、零分配行数、软换行与折叠/展开全部文案', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })

    const md = '```ts title="demo.ts"\nconst x = 1\n```'
    const single = mountMarkdown({ content: md })

    expect(single.host.querySelector('.u-ai-md__code-lang')?.textContent).toBe('ts')
    expect(single.host.querySelector('.u-ai-md__code-title')?.textContent).toBe('demo.ts')
    expect(single.host.querySelector('.u-ai-md__code-pre code')?.textContent).toBe('const x = 1\n')
    expect(single.host.querySelector('.u-ai-md__code-lines')).toBeNull()
    expect(single.host.querySelector('[aria-expanded]')).toBeNull()

    const copyBtn = single.host.querySelector<HTMLButtonElement>('.u-ai-md__code-copy')!
    copyBtn.click()
    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('const x = 1\n')
    })
    await nextTick()
    expect(copyBtn.classList.contains('is-copied')).toBe(true)
    expect(copyBtn.getAttribute('title')).toBe('已复制')
    single.unmount()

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
    collapseBtn.click()
    await nextTick()
    expect(block.classList.contains('is-collapsed')).toBe(true)

    const expandBtn = host.querySelector<HTMLButtonElement>('.u-ai-md__code-expand')!
    expect(expandBtn.textContent?.trim()).toBe('展开全部 18 行')
    expandBtn.click()
    await nextTick()
    expect(block.classList.contains('is-collapsed')).toBe(false)

    unmount()
  })

  it('支持 highlightCode 与 renderMath 钩子（普通 VNode 安全渲染，{ html } 显式走 innerHTML）', () => {
    const { host, unmount } = mountMarkdown({
      content: [
        '```ts filename="a.ts"',
        'const x = 1',
        '```',
        '',
        '```js',
        'const y = 2',
        '```',
        '',
        '行内 $a+b$',
        '',
        '$$',
        'c = d',
        '$$'
      ].join('\n'),
      options: {
        highlightCode: (code, lang, meta) => {
          if (lang === 'ts') return { html: `<span class="hl" data-meta='${meta}'>${code}</span>` }
          return h('span', { class: 'vnode-hl' }, `VNODE:${code.trim()}`)
        },
        renderMath: (latex, display) =>
          display
            ? { html: `<span class="katex-block">${latex}</span>` }
            : h('span', { class: 'katex-inline' }, `MATH(${latex})`)
      }
    })

    const hl = host.querySelector('.hl')
    expect(hl?.getAttribute('data-meta')).toBe('filename="a.ts"')
    expect(hl?.textContent).toContain('const x = 1')
    expect(host.querySelector('.vnode-hl')?.textContent).toBe('VNODE:const y = 2')
    expect(host.querySelector('.katex-inline')?.textContent).toBe('MATH(a+b)')
    expect(host.querySelector('.katex-block')?.textContent).toBe('c = d')
    unmount()

    // 返回纯字符串时不走 innerHTML（防 XSS）
    const safeStr = mountMarkdown({
      content: '```html\n<b>x</b>\n```',
      options: { highlightCode: () => '<img src=x onerror=alert(1)>' }
    })
    expect(safeStr.host.querySelector('img')).toBeNull()
    expect(safeStr.host.querySelector('.u-ai-md__code-pre')?.textContent).toContain('<img')
    safeStr.unmount()
  })

  it('区分块级图与行内小图，支持键盘 Enter/Space 预览与 transformUrl', () => {
    const onPreviewImage = vi.fn()
    const md = [
      '![独立卡片图](https://example.com/card.png)',
      '',
      '文字内嵌 ![徽章](https://example.com/badge.png) 文本',
      '',
      '[跳转](/docs/guide) [拦截](/blocked)'
    ].join('\n')

    const { host, unmount } = mountMarkdown({
      content: md,
      onPreviewImage,
      options: {
        transformUrl: (url, kind) => {
          if (url === '/blocked') return null
          return kind === 'link' ? `https://cdn.example.com${url}` : `${url}?v=2`
        }
      }
    })

    const frames = [...host.querySelectorAll('.u-ai-md__image-frame')]
    expect(frames).toHaveLength(2)
    expect(frames[0]!.classList.contains('is-block')).toBe(true)
    expect(frames[0]!.querySelector('.u-ai-md__image-caption')?.textContent).toBe('独立卡片图')
    expect(frames[1]!.classList.contains('is-inline')).toBe(true)
    expect(frames[1]!.querySelector('.u-ai-md__image-caption')).toBeNull()

    const cardImg = frames[0]!.querySelector<HTMLImageElement>('img.u-ai-md__image')!
    expect(cardImg.getAttribute('src')).toBe('https://example.com/card.png?v=2')
    expect(cardImg.getAttribute('role')).toBe('button')
    expect(cardImg.getAttribute('tabindex')).toBe('0')
    cardImg.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    cardImg.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }))
    expect(onPreviewImage).toHaveBeenCalledTimes(2)
    expect(onPreviewImage).toHaveBeenCalledWith('https://example.com/card.png?v=2', '独立卡片图')

    const links = [...host.querySelectorAll('a.u-ai-md__link')]
    expect(links).toHaveLength(1)
    expect(links[0]!.getAttribute('href')).toBe('https://cdn.example.com/docs/guide')
    expect(host.textContent).toContain('拦截')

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

  it('校验链接与图片协议、支持 openLinksInNewTab', () => {
    const md = [
      '[安全外链](https://example.com)',
      '[恶意链接](javascript:alert(1))',
      '[VB链接](vbscript:msgbox(1))',
      '[HTML数据](data:text/html,<script>alert(1)</script>)',
      '',
      '![PNG图](data:image/png;base64,AAA)',
      '![SVG图](data:image/svg+xml;base64,BBB)'
    ].join('\n')

    const m1 = mountMarkdown({ content: md })
    const safeLink = m1.host.querySelector('a.u-ai-md__link')!
    expect(safeLink.getAttribute('href')).toBe('https://example.com')
    expect(safeLink.getAttribute('target')).toBe('_blank')
    expect(safeLink.getAttribute('rel')).toBe('noopener noreferrer')
    expect(m1.host.querySelectorAll('a')).toHaveLength(1)

    const imgs = [...m1.host.querySelectorAll('img.u-ai-md__image')]
    expect(imgs).toHaveLength(1)
    expect(imgs[0]!.getAttribute('src')).toBe('data:image/png;base64,AAA')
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

  it('支持 extraExtensions、自定义 callouts 与安全转义原始 HTML', () => {
    const md = [
      '::: secret',
      '机密内容',
      ':::',
      '',
      '行内公式 $E = mc^2$',
      '',
      '<script>window.__xss = 1</script>'
    ].join('\n')

    const { host, unmount } = mountMarkdown({
      content: md,
      options: {
        extraExtensions: [htmlExt()],
        callouts: { secret: { title: '机密提示', tone: 'danger' } }
      }
    })

    // extraExtensions 保留了默认 math + callout，同时启用了 htmlExt
    expect(host.querySelector('.u-ai-md__math-inline')?.textContent).toBe('E = mc^2')
    const secret = host.querySelector('.u-ai-md__container--secret')
    expect(secret?.classList.contains('u-ai-md__container--danger')).toBe(true)
    expect(secret?.querySelector('.u-ai-md__container-title')?.textContent).toBe('机密提示')
    expect(host.querySelector('script')).toBeNull()
    expect(host.querySelector('.u-ai-md__html-block')?.textContent).toContain('<script>')
    unmount()
  })

  it('流式原地封口保持 DOM 引用稳定，列表/表格子节点按 NodeMemo 隔离', async () => {
    const { host, content, final, unmount } = mountMarkdown({
      content: '第一段\n\n- 条目1\n- 条目2',
      final: false
    })

    const firstParaBefore = host.querySelector('p.u-ai-md__paragraph')!
    const firstLiBefore = host.querySelector('li.u-ai-md__list-item')!

    content.value = '第一段\n\n- 条目1\n- 条目2\n- 条目3 **加粗中'
    await nextTick()

    expect(host.querySelector('p.u-ai-md__paragraph')).toBe(firstParaBefore)
    expect(host.querySelector('li.u-ai-md__list-item')).toBe(firstLiBefore)
    expect(host.querySelector('strong')?.textContent).toBe('加粗中')

    // final: false -> true 原地 engine.end() 封口，绝不整树重挂
    content.value = '第一段\n\n- 条目1\n- 条目2\n- 条目3 **加粗完成**'
    final.value = true
    await nextTick()
    expect(host.querySelector('p.u-ai-md__paragraph')).toBe(firstParaBefore)
    expect(host.querySelector('li.u-ai-md__list-item')).toBe(firstLiBefore)
    expect(host.querySelector('strong')?.textContent).toBe('加粗完成')

    unmount()
  })

  it('流式动画门控：历史消息无动画，流式消息结束 360ms 后自动复位 animated', async () => {
    vi.useFakeTimers()

    const history = mountMarkdown({ content: '历史消息', final: true })
    const historyRoot = history.host.querySelector('.u-ai-md')!
    expect(historyRoot.classList.contains('is-animated')).toBe(false)
    expect(historyRoot.classList.contains('is-streaming')).toBe(false)
    history.unmount()

    const stream = mountMarkdown({ content: '流式消息', final: false })
    const streamRoot = stream.host.querySelector('.u-ai-md')!
    expect(streamRoot.classList.contains('is-animated')).toBe(true)
    expect(streamRoot.classList.contains('is-streaming')).toBe(true)

    stream.final.value = true
    await nextTick()
    expect(streamRoot.classList.contains('is-animated')).toBe(true)
    expect(streamRoot.classList.contains('is-streaming')).toBe(false)

    vi.advanceTimersByTime(360)
    await nextTick()
    expect(streamRoot.classList.contains('is-animated')).toBe(false)

    stream.unmount()
  })

  it('支持自定义 renderer（含第 3 参数 defaultRender）、fallback、extensions 与 decodeEntity', () => {
    const { host, unmount } = mountMarkdown({
      content: '```mermaid\ngraph LR\n```\n\n```js\nconst a = 1\n```\n\n段落 &custom;',
      options: {
        decodeEntity: (name) => (name === 'custom' ? '解码值' : null),
        renderer: {
          codeBlock: (node, _ctx, defaultRender) =>
            node.info.trim() === 'mermaid'
              ? h('div', { class: 'mermaid-box' }, node.value.trim())
              : defaultRender()
        }
      }
    })

    expect(host.querySelector('.mermaid-box')?.textContent).toBe('graph LR')
    expect(host.querySelector('.u-ai-md__code-lang')?.textContent).toBe('js')
    expect(host.textContent).toContain('段落 解码值')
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

    const m4 = mountMarkdown({
      content: '| 列 |\n| --- |\n| 值 |',
      options: {
        renderer: { tableCell: undefined },
        fallback: (node) => h('td', { class: 'fb-cell' }, `fb:${node.type}`)
      }
    })
    expect(m4.host.querySelectorAll('.fb-cell').length).toBe(2)
    m4.unmount()
  })
})
