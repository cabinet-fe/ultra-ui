import { defineTool, parseToolResult, type ChatTool, type ChatToolCall } from '@veltra/ai'
import { FolderOpened, View } from '@veltra/icons/normal'

import FilePreviewPanel from './file-preview-panel.vue'
import {
  findUploadedFile,
  listUploadedFileSummaries,
  resolveUploadedFiles,
  type UploadedFileSummary
} from './store'

export interface PreviewFileArgs {
  /** 要预览的文件 fileId 或文件名列表；缺省预览当前全部已上传文件 */
  fileIds?: string[]
  /** 多文件预览时默认展示的 fileId 或文件名 */
  activeFileId?: string
  /** 可选面板短标题 */
  summary?: string
}

export interface PreviewFileResult {
  files: UploadedFileSummary[]
  activeFileId: string
}

function filePreviewPanelTitle(args: PreviewFileArgs | undefined, toolCall: ChatToolCall): string {
  const parsed = parseToolResult<PreviewFileResult>(toolCall.result)
  const files = parsed?.files
  if (files?.length === 1) return files[0]!.name
  if (files && files.length > 1) return `${files[0]!.name} 等 ${files.length} 个文件`
  if (typeof args?.summary === 'string' && args.summary.trim()) return args.summary.trim()
  if (args?.fileIds?.length === 1) {
    const matched = findUploadedFile(args.fileIds[0]!)
    return matched?.name ?? args.fileIds[0]!
  }
  return '文件预览'
}

export function createPreviewFileTool(options?: {
  defer?: boolean
}): ChatTool<PreviewFileArgs, PreviewFileResult> {
  return defineTool<PreviewFileArgs, PreviewFileResult>({
    name: 'previewFile',
    description:
      '在右侧面板使用 UFileViewer 直接预览用户上传的本地文件（支持 PDF / DOCX / OFD / Excel / CSV / 图片 / 视频 / 文本与代码）。可传单个或多个 fileId（或文件名），多文件自动带侧栏切换；省略 fileIds 时默认预览当前全部已上传文件。',
    label: '预览文件',
    icon: View,
    defer: options?.defer ?? true,
    render: FilePreviewPanel,
    renderTo: 'panel',
    panelWidth: 760,
    panelTitle: filePreviewPanelTitle,
    parameters: {
      type: 'object',
      properties: {
        fileIds: {
          type: 'array',
          description: '要预览的文件 fileId 或文件名列表；缺省时预览当前全部已上传文件',
          items: { type: 'string' }
        },
        activeFileId: {
          type: 'string',
          description: '多文件预览时默认激活展示的 fileId 或文件名（可选）'
        },
        summary: { type: 'string', description: '面板短标题（可选，缺省自动取文件名）' }
      }
    },
    execute: (args) => {
      const records = resolveUploadedFiles(args?.fileIds)
      const explicitIds = Boolean(args?.fileIds?.some((item) => item.trim()))
      const preferred = args?.activeFileId
        ? findUploadedFile(args.activeFileId, records)
        : undefined
      const active = preferred ?? (explicitIds ? records[0]! : records[records.length - 1]!)
      return {
        files: records.map(({ file: _file, ...summary }) => summary),
        activeFileId: active.fileId
      }
    }
  })
}

export const filePreviewTools: ChatTool[] = [
  defineTool<Record<string, never>, { files: UploadedFileSummary[] }>({
    name: 'listUploadedFiles',
    description:
      '列出当前页面已上传到本地缓存的全部文件（含 fileId、文件名、预览类别 kind 与大小）。不确定有哪些可预览文件时先调用。',
    label: '查看已上传文件',
    icon: FolderOpened,
    defer: true,
    parallel: true,
    parameters: { type: 'object', properties: {} },
    execute: () => ({ files: listUploadedFileSummaries() })
  }),
  createPreviewFileTool({ defer: true })
]
