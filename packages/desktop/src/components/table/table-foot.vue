<template>
  <tfoot v-if="tableSlots.foot || showSummary" :class="cls.e('foot')">
    <tr v-if="showSummary">
      <td
        v-if="leafColumns[0]"
        :class="getCellClass(leafColumns[0])"
        :style="{
          ...leafColumns[0].cellStyle,
          right: withUnit(leafColumns[0].style.right, 'px'),
          left: withUnit(leafColumns[0].style.left, 'px')
        }"
      >
        <div :class="contentCls">合计:</div>
      </td>
      <td
        v-for="column of leafColumns.slice(1)"
        :class="getCellClass(column)"
        :key="column.key"
        :style="{
          ...column.cellStyle,
          right: withUnit(column.style.right, 'px'),
          left: withUnit(column.style.left, 'px')
        }"
      >
        <div :class="contentCls">
          <u-node-render :content="getColumnSummaryNode(column)" />
        </div>
      </td>
    </tr>
    <slot />
  </tfoot>
</template>

<script lang="ts">
import { bem, withUnit, type RenderReturn } from '@veltra/utils'

const contentCls = bem('table').e('cell-content')
</script>

<script lang="ts" setup>
import './style'
import { $n } from '@cat-kit/core'
import { computed, inject } from 'vue'

import { UNodeRender } from '../node-render'
import { TableDIKey } from './di'
import type { ColumnNode } from './node/col'

defineOptions({ name: 'UTableFoot' })

const { cls, columnConfig, rows, checkedRows, tableSlots, getCellClass } = inject(TableDIKey)!

const { leafColumns } = columnConfig

const showSummary = computed(() => {
  return leafColumns.value.some((col) => !!col.data.summary)
})

function computeSummary(key: string) {
  let sum = 0
  let i = 0

  while (i < rows.value.length) {
    sum = $n.plus(sum, rows.value[i]!.data[key] ?? 0)
    if (isNaN(sum)) return sum
    i++
  }

  return sum
}

const summaryRow = computed<Record<string, any>>(() => {
  return leafColumns.value.reduce((acc, column) => {
    if (column.data.summary) {
      acc[column.key] = computeSummary(column.key)
    }
    return acc
  }, {})
})

function getColumnSummaryNode(column: ColumnNode): RenderReturn {
  const { summary } = column.data

  if (!summary) return null

  let total = summaryRow.value[column.key]

  if (typeof summary === 'function') {
    return summary({ total, rows: rows.value, checkedRows: checkedRows.value, column })
  }
  return total
}

defineExpose({
  getSummaryRow(): Record<string, any> {
    return summaryRow.value
  }
})
</script>
