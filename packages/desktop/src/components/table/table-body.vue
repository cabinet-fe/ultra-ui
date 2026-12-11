<template>
  <tbody :class="bodyCls">
    <template v-for="{ row, index } of tableRows" :key="row.uid">
      <UExpandTableRow v-if="row.isExpandRow" :row="row" :index="index" />
      <UTableRow v-else :row="row" :index="index" />
    </template>

    <tr v-if="!rows.length" :class="emptyRowCls">
      <td :colspan="leafColumns.length">
        <div :class="emptyCls">
          <slot name="empty">
            <UEmpty />
          </slot>
        </div>
      </td>
    </tr>

    <slot></slot>
  </tbody>
</template>

<script lang="ts" setup>
import './style'
import { computed, inject } from 'vue'

import { UEmpty } from '../empty'
import { TableDIKey } from './di'
import { UTableRow, UExpandTableRow } from './table-row'

defineOptions({ name: 'UTableBody' })

const { cls, rows, virtualList, columnConfig, virtualEnabled } = inject(TableDIKey)!
const { leafColumns } = columnConfig

// A1 的同族优化：把 body / empty / empty-row 等静态 class 一次性取出，
// 避免每次 render 触发 `cls.e` 的字符串拼接。
const bodyCls = cls.e('body')
const emptyRowCls = cls.e('row')
const emptyCls = cls.e('empty')

const tableRows = computed(() => {
  if (!virtualEnabled.value) {
    return rows.value.map((row, index) => ({ row, index }))
  }

  // 虚拟列表：仅渲染可视窗口内的行，位置由 table.vue 中的 before/after 占位 tbody 撑开
  return virtualList.value.map((item) => ({ row: rows.value[item.index]!, index: item.index }))
})
</script>
