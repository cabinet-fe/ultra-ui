<template>
  <div class="data-table-panel">
    <div v-if="toolCall.status === 'error'" class="data-table-panel__tip">
      数据表格渲染失败：{{ toolCall.error }}
    </div>
    <div v-else-if="!input" class="data-table-panel__tip">正在准备数据表格…</div>
    <template v-else>
      <div class="data-table-panel__head">
        <div class="data-table-panel__summary">{{ input.summary }}</div>
        <div class="data-table-panel__meta">
          共 {{ input.rows.length }} 行 · {{ columns.length }} 列
          <template v-if="input.rows.length > VIRTUAL_THRESHOLD"> · 虚拟滚动</template>
        </div>
      </div>
      <div class="data-table-panel__table">
        <u-table
          :columns="columns"
          :data="input.rows"
          border
          show-index
          text-ellipsis
          :virtual-threshold="VIRTUAL_THRESHOLD"
          style="height: 100%"
        />
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
import type { ChatToolRenderProps } from '@veltra/ai'
import { UTable, type TableColumn } from '@veltra/desktop'
import { computed } from 'vue'

import { resolveDataTableColumns, type RenderDataTableInput } from './render-data-table-input'

defineOptions({ name: 'DataTablePanel' })

/** 超过阈值交给 UTable 虚拟滚动，长表格只在可视窗口渲染行 */
const VIRTUAL_THRESHOLD = 80

const { toolCall, args } = defineProps<ChatToolRenderProps<RenderDataTableInput>>()

/** 渲染载荷直接来自框架预解析的强类型 args；流式参数未闭合时为 undefined */
const input = computed<RenderDataTableInput | null>(() => {
  if (!args || !Array.isArray(args.rows) || typeof args.summary !== 'string') return null
  return args
})

const columns = computed<TableColumn[]>(() => {
  if (!input.value) return []
  return resolveDataTableColumns(input.value).map((column) => ({
    key: column.key,
    name: column.label,
    align: column.align,
    width: column.width
  }))
})
</script>

<style scoped lang="scss">
// 面板体是 UScroll 的内容层（高度 auto），绝对定位挂到 UScroll 根（position: relative）铺满面板体
.data-table-panel {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
}

.data-table-panel__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
  padding: 12px 16px;
}

.data-table-panel__summary {
  min-width: 0;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.5;
}

.data-table-panel__meta {
  flex-shrink: 0;
  color: var(--u-text-color-second);
  font-size: 12px;
}

.data-table-panel__table {
  flex: 1;
  min-height: 0;
  padding: 0 16px 16px;
  box-sizing: border-box;
}

.data-table-panel__tip {
  padding: 24px;
  color: var(--u-text-color-second);
  font-size: 13px;
  text-align: center;
}
</style>
