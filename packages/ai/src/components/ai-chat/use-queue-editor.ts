import { ref, toValue, type MaybeRefOrGetter, type Ref } from 'vue'

import type { ChatAttachment, ChatQueuedMessage } from '../../chat/types'

export interface QueueEditorComposer {
  getContent: () => string
  setContent: (content: string) => void
  addAttachments?: (items: ChatAttachment[]) => void
}

export interface UseQueueEditorOptions {
  /** 待发送队列 */
  queue: Ref<ChatQueuedMessage[]>
  /** 从队列移除并返回指定项 */
  removeQueued: (id: string) => ChatQueuedMessage | undefined
  /** 向队列插入一条消息（支持 beforeId 原位置锚点） */
  enqueue: (content: string, attachments?: ChatAttachment[], beforeId?: string) => ChatQueuedMessage
  /** 关联的输入区组件引用 */
  composer: MaybeRefOrGetter<QueueEditorComposer | null | undefined>
  /** 输入区附件的双向 ref（推荐与 UAiComposer v-model:attachments 绑定以完整保留/切换附件） */
  attachments?: Ref<ChatAttachment[]>
  /** 未传 attachments ref 时，取回或还原队列项附件的通知回调 */
  onRestoreAttachments?: (items: ChatAttachment[]) => void
  /** 非编辑态提交时的默认发送函数 */
  send?: (content: string, attachments?: ChatAttachment[]) => void
}

export interface UseQueueEditorReturn {
  /**
   * 编辑中的队列项原后继 id：
   * - `undefined`：当前无编辑中的队列项
   * - `null`：原位置在队尾
   * - `string`：提交或还原时插回该后继项之前
   */
  editingSuccessor: Ref<string | null | undefined>
  /** 取回指定队列项进入输入框编辑（若已有未提交编辑会先按原锚点放回） */
  startEdit: (id: string) => void
  /** 将输入框中未提交的编辑内容与附件按原锚点放回队列 */
  restoreEditing: () => void
  /** 编辑态按原锚点插回队列；非编辑态走正常发送 */
  submitOrSend: (
    content: string,
    attachments?: ChatAttachment[],
    fallbackSend?: (content: string, attachments?: ChatAttachment[]) => void
  ) => void
}

/**
 * 管理待发送队列项取回输入框编辑并按原锚点放回（完整保留附件不丢失）。
 */
export function useQueueEditor(options: UseQueueEditorOptions): UseQueueEditorReturn {
  const editingSuccessor = ref<string | null | undefined>(undefined)
  /** 未传 attachments ref 时的附件兜底缓存，防止切换编辑项时丢失原附件 */
  let savedAttachments: ChatAttachment[] = []

  const restoreEditing = () => {
    if (editingSuccessor.value === undefined) return

    const composer = toValue(options.composer)
    const content = composer?.getContent().trim() ?? ''
    const currentAttachments = options.attachments
      ? [...options.attachments.value]
      : [...savedAttachments]

    if (content || currentAttachments.length) {
      options.enqueue(
        content,
        currentAttachments.length ? currentAttachments : undefined,
        editingSuccessor.value ?? undefined
      )
    }

    composer?.setContent('')
    if (options.attachments) {
      options.attachments.value = []
    }
    if (options.onRestoreAttachments) {
      options.onRestoreAttachments([])
    }
    savedAttachments = []
    editingSuccessor.value = undefined
  }

  const startEdit = (id: string) => {
    restoreEditing()

    const index = options.queue.value.findIndex((item) => item.id === id)
    if (index === -1) return
    editingSuccessor.value = options.queue.value[index + 1]?.id ?? null

    const item = options.removeQueued(id)
    if (!item) {
      editingSuccessor.value = undefined
      return
    }

    const composer = toValue(options.composer)
    composer?.setContent(item.content)

    const restored = item.attachments?.length ? [...item.attachments] : []
    savedAttachments = restored
    if (options.attachments) {
      options.attachments.value = restored
    }
    if (options.onRestoreAttachments) {
      options.onRestoreAttachments(restored)
    } else if (!options.attachments && restored.length) {
      composer?.addAttachments?.(restored)
    }
  }

  const submitOrSend = (
    content: string,
    attachments?: ChatAttachment[],
    fallbackSend?: (content: string, attachments?: ChatAttachment[]) => void
  ) => {
    const normalizedAttachments = attachments?.length ? attachments : undefined
    if (editingSuccessor.value !== undefined) {
      const beforeId = editingSuccessor.value ?? undefined
      editingSuccessor.value = undefined
      savedAttachments = []
      options.enqueue(content, normalizedAttachments, beforeId)
      return
    }
    ;(fallbackSend ?? options.send)?.(content, normalizedAttachments)
  }

  return { editingSuccessor, startEdit, restoreEditing, submitOrSend }
}
