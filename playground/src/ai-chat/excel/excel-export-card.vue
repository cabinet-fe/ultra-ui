<template>
  <div class="excel-export-card">
    <template v-if="result">
      <div class="excel-export-card__main">
        <span class="excel-export-card__badge">XLSX</span>
        <div class="excel-export-card__info">
          <div class="excel-export-card__name">{{ result.fileName }}</div>
          <div class="excel-export-card__meta">
            {{ result.sheetName }} · {{ result.rowCount }} 行 × {{ result.columnCount }} 列 ·
            {{ sizeText }}
          </div>
        </div>
        <u-button size="small" type="primary" :disabled="downloaded" @click="handleDownload">
          {{ downloaded ? '已下载' : '下载 Excel' }}
        </u-button>
      </div>
      <div v-if="downloadError" class="excel-export-card__error">{{ downloadError }}</div>
    </template>
    <div v-else-if="isStopped" class="excel-export-card__tip">已停止生成 Excel</div>
    <div v-else-if="toolCall.status === 'error'" class="excel-export-card__tip">
      生成 Excel 失败：{{ toolCall.error }}
    </div>
    <div v-else class="excel-export-card__tip">正在查询数据库并生成 Excel…</div>
  </div>
</template>

<script lang="ts" setup>
import { isToolAborted, type ChatToolRenderProps } from '@veltra/ai'
import { UButton } from '@veltra/desktop'
import { computed, ref } from 'vue'

import { downloadGeneratedExcel, type ExportedExcelMeta } from './db-export'

defineOptions({ name: 'ExcelExportCard' })

const { toolCall, result } = defineProps<ChatToolRenderProps<unknown, ExportedExcelMeta>>()

const downloaded = ref(false)
const downloadError = ref('')

const isStopped = computed(() => toolCall.status === 'rejected' || isToolAborted(toolCall))

const sizeText = computed(() => {
  const size = result?.size ?? 0
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / 1024 / 1024).toFixed(1)} MB`
})

function handleDownload(): void {
  if (!result) return
  downloadError.value = ''
  if (!downloadGeneratedExcel(result.fileId)) {
    downloadError.value = '文件已过期并释放，请重新生成'
    return
  }
  downloaded.value = true
}
</script>

<style scoped lang="scss">
.excel-export-card {
  padding: 12px 14px;
  border: 1px solid var(--u-border-color);
  border-radius: var(--u-radius-large);
  background: var(--u-bg-color-top);
}

.excel-export-card__main {
  display: flex;
  align-items: center;
  gap: 12px;
}

.excel-export-card__badge {
  flex-shrink: 0;
  padding: 4px 7px;
  border-radius: var(--u-radius-default);
  background: rgb(33 115 70 / 12%);
  color: rgb(33 115 70);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.excel-export-card__info {
  flex: 1;
  min-width: 0;
}

.excel-export-card__name {
  overflow: hidden;
  font-size: 13px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.excel-export-card__meta {
  margin-top: 2px;
  color: var(--u-text-color-second);
  font-size: 12px;
}

.excel-export-card__error {
  margin-top: 8px;
  color: var(--u-color-danger);
  font-size: 12px;
}

.excel-export-card__tip {
  color: var(--u-text-color-second);
  font-size: 13px;
}
</style>
