import type { ChatToolCall } from '@veltra/ai'
import { afterEach, describe, expect, it } from 'vite-plus/test'

import {
  clearUploadedFiles,
  formatFileSize,
  inferPreviewKind,
  listUploadedFileSummaries,
  registerUploadedFile,
  removeUploadedFile,
  resolveUploadedFiles,
  toFileViewerItem,
  uploadedFiles
} from './store'
import { createPreviewFileTool } from './tools'

afterEach(() => {
  clearUploadedFiles()
})

function makeFile(name: string, content = 'demo', type = ''): File {
  return new File([content], name, { type })
}

describe('file-preview store & tools', () => {
  it('inferPreviewKind 按扩展名与 MIME 正确分类', () => {
    expect(inferPreviewKind('report.pdf')).toBe('pdf')
    expect(inferPreviewKind('plan.docx')).toBe('docx')
    expect(inferPreviewKind('invoice.ofd')).toBe('ofd')
    expect(inferPreviewKind('sales.xlsx')).toBe('sheet')
    expect(inferPreviewKind('data.csv')).toBe('sheet')
    expect(inferPreviewKind('poster.png')).toBe('image')
    expect(inferPreviewKind('demo.mp4')).toBe('video')
    expect(inferPreviewKind('README.md')).toBe('text')
    expect(inferPreviewKind('blob', 'application/pdf')).toBe('pdf')
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(2048)).toBe('2.0 KB')
  })

  it('支持按 fileId、文件名解析与缺省全量预览，同名取最新上传', () => {
    const first = registerUploadedFile(makeFile('report.pdf', 'v1', 'application/pdf'), 'f-pdf-1')
    const excel = registerUploadedFile(makeFile('sales.xlsx', 'xlsx'), 'excel_1')
    const newer = registerUploadedFile(makeFile('report.pdf', 'v2', 'application/pdf'), 'f-pdf-2')

    expect(uploadedFiles.value).toHaveLength(3)
    expect(listUploadedFileSummaries().map((f) => f.fileId)).toEqual([
      'f-pdf-1',
      'excel_1',
      'f-pdf-2'
    ])

    // 缺省返回全部上传文件
    expect(resolveUploadedFiles().map((r) => r.fileId)).toEqual(['f-pdf-1', 'excel_1', 'f-pdf-2'])

    // 按 fileId 精确匹配 + 按文件名匹配最新并去重
    const resolved = resolveUploadedFiles(['excel_1', 'report.pdf', 'f-pdf-2'])
    expect(resolved.map((r) => r.fileId)).toEqual(['excel_1', 'f-pdf-2'])

    // 转换为 UFileViewer 项保留原始 File 引用
    const item = toFileViewerItem(resolved[0]!)
    expect(item.id).toBe(excel.fileId)
    expect(item.kind).toBe('sheet')
    expect(item.src).toBeInstanceOf(File)

    // 移除后同步摘要，找不到时给出清晰错误
    removeUploadedFile(first.fileId)
    expect(uploadedFiles.value).toHaveLength(2)
    expect(() => resolveUploadedFiles(['missing.pdf'])).toThrow(/missing\.pdf/)
    expect(newer.kind).toBe('pdf')
  })

  it('previewFile 工具执行返回文件摘要与默认激活项，并推导面板标题', async () => {
    const tool = createPreviewFileTool({ defer: false })
    const dummyCall: ChatToolCall = {
      id: 'c-preview-1',
      name: 'previewFile',
      arguments: '{}',
      status: 'running'
    }
    const ctx = {
      toolCall: dummyCall,
      signal: new AbortController().signal,
      requestInteraction: async () => ({ ok: false })
    }

    // 未上传任何文件时报错提示
    expect(() => tool.execute({}, ctx)).toThrow(/尚未上传/)

    const f1 = registerUploadedFile(makeFile('a.pdf', 'a', 'application/pdf'), 'f1')
    const f2 = registerUploadedFile(makeFile('b.docx', 'b'), 'f2')

    // 省略 fileIds 默认预览全部并聚焦最新上传文件
    const allRes = await tool.execute({}, ctx)
    expect(allRes.files.map((f) => f.fileId)).toEqual([f1.fileId, f2.fileId])
    expect(allRes.activeFileId).toBe(f2.fileId)

    // 显式指定 fileIds 默认聚焦首项
    const singleRes = await tool.execute({ fileIds: ['a.pdf'] }, ctx)
    expect(singleRes.files).toHaveLength(1)
    expect(singleRes.activeFileId).toBe(f1.fileId)

    // panelTitle 正确推导单文件与多文件标题
    const panelTitle = tool.panelTitle as (args: unknown, call: ChatToolCall) => string
    expect(
      panelTitle(
        { fileIds: ['a.pdf'] },
        { ...dummyCall, status: 'success', result: JSON.stringify(singleRes) }
      )
    ).toBe('a.pdf')
    expect(
      panelTitle({}, { ...dummyCall, status: 'success', result: JSON.stringify(allRes) })
    ).toBe('a.pdf 等 2 个文件')
  })
})
