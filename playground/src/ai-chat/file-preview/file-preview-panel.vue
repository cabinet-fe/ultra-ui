<template>
  <div class="file-preview-panel">
    <div v-if="toolCall.status === 'error'" class="file-preview-panel__tip">
      文件预览失败：{{ toolCall.error }}
    </div>
    <div v-else-if="stopped" class="file-preview-panel__tip">已停止预览文件</div>
    <div v-else-if="loading" class="file-preview-panel__tip">正在准备文件预览…</div>
    <div v-else-if="!viewerFiles.length" class="file-preview-panel__tip">
      文件已从本地缓存移除，请重新上传后再预览
    </div>
    <div v-else class="file-preview-panel__viewer">
      <u-file-viewer v-model="activeId" :files="viewerFiles" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { isToolAborted, type ChatToolRenderProps } from '@veltra/ai'
import { UFileViewer, type FileViewerItem } from '@veltra/desktop'
import { computed, ref, watch } from 'vue'

import { getUploadedFile, toFileViewerItem, uploadedFiles } from './store'
import type { PreviewFileArgs, PreviewFileResult } from './tools'

defineOptions({ name: 'FilePreviewPanel' })

const { toolCall, result } = defineProps<ChatToolRenderProps<PreviewFileArgs, PreviewFileResult>>()

const loading = computed(() =>
  ['streaming', 'pending', 'running', 'awaiting-confirm'].includes(toolCall.status)
)

const stopped = computed(() => toolCall.status === 'rejected' || isToolAborted(toolCall))

/** 响应 uploadedFiles 变化，确保外部移除缓存文件后视图同步收敛 */
const viewerFiles = computed<FileViewerItem[]>(() => {
  void uploadedFiles.value
  const list = result?.files
  if (!Array.isArray(list) || !list.length) return []
  const items: FileViewerItem[] = []
  for (const meta of list) {
    const record = getUploadedFile(meta.fileId)
    if (record) items.push(toFileViewerItem(record))
  }
  return items
})

const activeId = ref<string | undefined>(result?.activeFileId)

watch(
  () => [result?.activeFileId, viewerFiles.value] as const,
  ([preferredId, files]) => {
    if (!files.length) {
      activeId.value = undefined
      return
    }
    if (activeId.value && files.some((item) => item.id === activeId.value)) return
    activeId.value =
      preferredId && files.some((item) => item.id === preferredId) ? preferredId : files[0]!.id
  },
  { immediate: true }
)
</script>

<style scoped lang="scss">
// 面板体是 UScroll 的内容层（高度 auto），绝对定位挂到 UScroll 根（position: relative）铺满面板体
.file-preview-panel {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
}

.file-preview-panel__viewer {
  flex: 1;
  min-height: 0;

  :deep(.u-file-viewer) {
    min-height: 0;
    border: none;
    border-radius: 0;
    box-shadow: none;
  }
}

.file-preview-panel__tip {
  padding: 24px;
  color: var(--u-text-color-second);
  font-size: 13px;
  text-align: center;
}
</style>
