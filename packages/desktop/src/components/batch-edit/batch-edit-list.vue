<template>
  <u-table
    v-bind="tableProps"
    :slots="slots"
    :class="[cls.e('table')]"
    :columns="columns"
    highlight-current
    :current="state.row"
    @update:current="handleUpdateCurrentRow"
    @update:checked="emit('update:checked', $event)"
    @update:selected="emit('update:selected', $event)"
  >
    <template #column:__action__="{ row }">
      <u-action-group :max="5" circle @click.stop>
        <u-action
          v-if="allowed('update', row)"
          :icon="props.readonly ? View : EditPen"
          :title="props.readonly ? '查看' : '编辑'"
          @run="startEdit(row)"
          v-bind="props.actionsProps?.update"
        />
        <u-action
          v-if="!props.readonly && !!props.tree && allowed('createChild', row)"
          :icon="AddChild"
          title="添加子级"
          @run="handleInsertChild(row)"
        />
        <u-action
          v-if="canDelete(row)"
          :icon="Delete"
          type="danger"
          title="删除"
          @run="handleDelete(row)"
          v-bind="props.actionsProps?.delete"
        />
        <u-action
          v-if="!props.readonly && allowed('create', row)"
          :icon="InsertToPrev"
          title="在上方插入"
          @run="handleInsertToPrev(row)"
        />
        <u-action
          v-if="!props.readonly && allowed('create', row)"
          :icon="InsertToNext"
          title="在下方插入"
          @run="handleInsertToNext(row)"
        />
      </u-action-group>
    </template>

    <template #append v-if="showCreateBtn">
      <div :class="cls.e('add')">
        <u-button
          :class="cls.e('add-btn')"
          :icon="Plus"
          :loading="state.loading"
          type="primary"
          plain
          @click.stop="handleCreate"
        >
          新增一行
        </u-button>
      </div>
    </template>
  </u-table>
</template>

<script setup lang="ts">
import './style'
import { o } from '@cat-kit/core'
import {
  AddChild,
  Delete,
  EditPen,
  InsertToNext,
  InsertToPrev,
  Plus,
  View
} from '@veltra/icons/normal'
import { computed, inject, type Slots } from 'vue'

import type { BatchEditFeature, TableRow } from '../../types'
import { UAction, UActionGroup } from '../action'
import { UButton } from '../button'
import { UTable } from '../table'
import { BatchEditDIKey } from './di'

defineOptions({ name: 'UBatchEditList' })

defineProps<{ slots: Slots }>()

const {
  cls,
  state,
  props,
  emit,
  staticFeatures,
  dynamicFeatures,
  startEdit,
  handleClose,
  handleCreate,
  handleDelete,
  handleInsertToNext,
  handleInsertToPrev,
  handleInsertChild
} = inject(BatchEditDIKey)!

const tableProps = computed(() => {
  return o(props as Record<string, any>).omit([
    'model',
    'columns',
    'cols',
    'readonly',
    'deleteMethod',
    'saveMethod',
    'features',
    'beforeCreate',
    'formMode',
    'quickEdit',
    'labelWidth',
    'actionsProps'
  ])
})

const hasNot = (value: BatchEditFeature[]) => value.every((v) => !staticFeatures.value.has(v))

const allowed = (feature: BatchEditFeature, row?: TableRow) => {
  return staticFeatures.value.has(feature) || !!dynamicFeatures.value[feature]?.(row)
}

const columns = computed(() => {
  // 只读模式的操作列只保留「查看」入口
  const related: BatchEditFeature[] = props.readonly
    ? ['update']
    : ['create', 'delete', 'createChild', 'update']
  if (hasNot(related)) return props.columns

  return (props.columns ?? []).concat({
    name: '操作',
    key: '__action__',
    align: 'center',
    // 最多 5 个圆形小按钮（部分主题 small 高度 28px）+ 4 条分隔线 + 单元格内边距，预留余量避免换行
    width: 220,
    fixed: 'right',
    resizable: false
  })
})

function canDelete(row: TableRow) {
  return !props.readonly && allowed('delete', row)
}

/**
 * 点击行打开编辑/查看表单；再次点击当前行取消选中并关闭表单。
 * update 特性关闭时点击行不响应
 */
function handleUpdateCurrentRow(row?: TableRow) {
  if (!allowed('update', row)) return

  if (row) {
    startEdit(row)
  } else {
    handleClose()
  }
}

const showCreateBtn = computed(() => {
  if (props.readonly) return false

  const hasFeature = staticFeatures.value.has('create') || dynamicFeatures.value.create?.()
  const createActionVisible = state.formActionType === 'create' && state.formVisible
  return hasFeature && !createActionVisible
})
</script>
