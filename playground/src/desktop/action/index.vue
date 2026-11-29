<template>
  <div class="demo">
    <section>
      <h3>表格操作列 · 超出 max 收进下拉菜单</h3>
      <u-table :columns="columns" :data="rows" show-index>
        <template #column:action>
          <u-action-group :max="3">
            <u-action v-for="name of actions" :key="name">{{ name }}</u-action>
            <u-action need-confirm type="danger">删除</u-action>
          </u-action-group>
        </template>
      </u-table>
      <p class="tip">max=3 时只显示前两个按钮 + 「更多」，其余项收进下拉菜单。</p>
    </section>

    <section>
      <h3>need-confirm · 气泡确认后才触发 run</h3>
      <div class="row">
        <u-action-group>
          <u-action @run="log = '编辑：run 触发'">编辑</u-action>
          <u-action need-confirm type="danger" @run="log = '删除：run 触发'">删除</u-action>
        </u-action-group>
        <span class="hint">{{ log }}</span>
      </div>
      <p class="tip">
        needConfirm 的项点击只弹确认气泡，确认后才触发 run，不要在 run 里再调 messageConfirm。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { TableColumn } from '@veltra/desktop'
import { defineTableColumns, UAction, UActionGroup, UTable } from '@veltra/desktop'
import { shallowRef } from 'vue'

const columns: TableColumn[] = defineTableColumns([
  { name: '姓名', key: 'name' },
  { name: '部门', key: 'dept' },
  { name: '操作', key: 'action', width: 200, align: 'center' }
])

const rows = [
  { name: '张三', dept: '研发部' },
  { name: '李四', dept: '设计部' },
  { name: '王五', dept: '财务部' }
]

const actions = ['查看', '编辑', '审批']
const log = shallowRef('等待操作')
</script>
