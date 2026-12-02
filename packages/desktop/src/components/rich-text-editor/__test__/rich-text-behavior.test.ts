// @vitest-environment happy-dom

import { LinkNode } from '@lexical/link'
import { ListItemNode, ListNode } from '@lexical/list'
import { HeadingNode, QuoteNode } from '@lexical/rich-text'
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $isParagraphNode,
  createEditor,
  type LexicalEditor
} from 'lexical'
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'

import { $isDocumentEmpty } from '../editor-content'
import { createImageResolver, insertImagesWithResolver, pickImageFiles } from '../image-insert'
import { ImageNode } from '../image-node'
import { $applyLink } from '../link'

function setupEditor() {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const editor: LexicalEditor = createEditor({
    namespace: 'rte-test',
    nodes: [HeadingNode, QuoteNode, ListNode, ListItemNode, LinkNode, ImageNode],
    onError: (error) => {
      throw error
    }
  })
  editor.setRootElement(container)
  return editor
}

function readHtml(editor: LexicalEditor) {
  return editor.getEditorState().read(() => {
    const root = $getRoot()
    return root.getChildren().map((child) => child.getType())
  })
}

describe('$isDocumentEmpty', () => {
  it('唯一空段落视为空文档', () => {
    const editor = setupEditor()
    expect(editor.getEditorState().read($isDocumentEmpty)).toBe(true)
  })

  it('空列表不算空文档（占位文本必须让位给列表符号）', () => {
    const editor = setupEditor()
    editor.update(
      () => {
        const root = $getRoot()
        root.clear()
        const list = new ListNode('bullet')
        const item = new ListItemNode()
        list.append(item)
        root.append(list)
      },
      { discrete: true }
    )
    expect(editor.getEditorState().read($isDocumentEmpty)).toBe(false)
  })

  it('段落有文字时非空', () => {
    const editor = setupEditor()
    editor.update(
      () => {
        const root = $getRoot()
        root.clear()
        const paragraph = $createParagraphNode()
        paragraph.append($createTextNode('内容'))
        root.append(paragraph)
      },
      { discrete: true }
    )
    expect(editor.getEditorState().read($isDocumentEmpty)).toBe(false)
  })
})

describe('$applyLink', () => {
  it('选中文字时包裹为链接，并归一化协议', () => {
    const editor = setupEditor()
    editor.update(
      () => {
        const root = $getRoot()
        root.clear()
        const paragraph = $createParagraphNode()
        paragraph.append($createTextNode('示例文字'))
        root.append(paragraph)
        paragraph.select(0, 4)
        expect($applyLink({ url: 'example.com', newWindow: true })).toBe(true)
      },
      { discrete: true }
    )

    const anchor = editor.getRootElement()!.querySelector('a')!
    expect(anchor.getAttribute('href')).toBe('https://example.com')
    expect(anchor.textContent).toBe('示例文字')
    expect(anchor.getAttribute('target')).toBe('_blank')
    expect(anchor.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('不新窗口打开时不写 target / rel', () => {
    const editor = setupEditor()
    editor.update(
      () => {
        const paragraph = $createParagraphNode()
        paragraph.append($createTextNode('示例文字'))
        $getRoot().append(paragraph)
        paragraph.select(0, 4)
        $applyLink({ url: '/relative/path', newWindow: false })
      },
      { discrete: true }
    )

    const anchor = editor.getRootElement()!.querySelector('a')!
    expect(anchor.getAttribute('href')).toBe('/relative/path')
    expect(anchor.hasAttribute('target')).toBe(false)
  })

  it('选区折叠时按显示文字插入链接，留空则用地址', () => {
    const editor = setupEditor()
    editor.update(
      () => {
        const paragraph = $createParagraphNode()
        $getRoot().append(paragraph)
        paragraph.selectStart()
        $applyLink({ url: 'https://a.com' })
      },
      { discrete: true }
    )

    expect(editor.getRootElement()!.querySelector('a')?.textContent).toBe('https://a.com')
    expect(readHtml(editor)).toEqual(['paragraph'])
    expect(editor.getEditorState().read(() => $isParagraphNode($getRoot().getFirstChild()!))).toBe(
      true
    )
  })

  it('空地址不写入内容', () => {
    const editor = setupEditor()
    let result = true
    editor.update(
      () => {
        const paragraph = $createParagraphNode()
        paragraph.append($createTextNode('文字'))
        $getRoot().append(paragraph)
        paragraph.select(0, 2)
        result = $applyLink({ url: '   ' })
      },
      { discrete: true }
    )
    expect(result).toBe(false)
    expect(editor.getRootElement()!.querySelector('a')).toBeNull()
  })
})

describe('图片解析器', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:mock') as typeof URL.createObjectURL
    URL.revokeObjectURL = vi.fn() as typeof URL.revokeObjectURL
  })

  it('未配置或仅 image: true 时无解析器', () => {
    expect(createImageResolver(false)).toBeNull()
    expect(createImageResolver(undefined)).toBeNull()
    expect(createImageResolver({})).toBeNull()
  })

  it('upload 原样透传返回值', async () => {
    const upload = vi.fn(async () => 'https://cdn.example.com/a.png')
    const resolve = createImageResolver({ upload })!
    const file = new File(['x'], 'a.png', { type: 'image/png' })
    expect(await resolve(file)).toBe('https://cdn.example.com/a.png')
    expect(upload).toHaveBeenCalledWith(file)
  })

  it('base64 读成 data URL，且优先于 upload', async () => {
    const upload = vi.fn(async () => 'https://cdn.example.com/a.png')
    const resolve = createImageResolver({ base64: true, upload })!
    const file = new File(['hello'], 'a.txt', { type: 'text/plain' })
    expect(await resolve(file)).toMatch(/^data:/)
    expect(upload).not.toHaveBeenCalled()
  })

  it('超过大小上限的图片被拒绝并回报原因', async () => {
    const editor = setupEditor()
    const big = new File([new Uint8Array(2048)], 'big.png', { type: 'image/png' })
    const errors = await insertImagesWithResolver(editor, [big], async () => 'x', 1024)
    expect(errors).toHaveLength(1)
    expect(errors[0]?.reason).toContain('big.png')
    expect(editor.getRootElement()!.querySelector('img')).toBeNull()
  })

  it('上传成功后 src 换成正式地址，失败则移除占位', async () => {
    const editor = setupEditor()
    const ok = new File(['a'], 'ok.png', { type: 'image/png' })
    const bad = new File(['b'], 'bad.png', { type: 'image/png' })

    const errors = await insertImagesWithResolver(
      editor,
      [ok, bad],
      async (file) => {
        if (file.name === 'bad.png') throw new Error('上传失败')
        return 'https://cdn.example.com/ok.png'
      },
      1024 * 1024
    )

    const images = editor.getRootElement()!.querySelectorAll('img')
    expect(images).toHaveLength(1)
    expect(images[0]!.getAttribute('src')).toBe('https://cdn.example.com/ok.png')
    expect(errors).toHaveLength(1)
    expect(errors[0]?.file.name).toBe('bad.png')
  })

  it('pickImageFiles 只保留 image/* 文件', () => {
    const files = [
      new File(['a'], 'a.png', { type: 'image/png' }),
      new File(['b'], 'b.txt', { type: 'text/plain' })
    ]
    expect(pickImageFiles(files).map((file) => file.name)).toEqual(['a.png'])
    expect(pickImageFiles([])).toEqual([])
    expect(pickImageFiles(null)).toEqual([])
  })
})
