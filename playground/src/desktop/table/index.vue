<template>
  <div class="demo">
    <section>
      <h3>基础用法 · columns + data，插槽操作列 + 多选</h3>
      <u-table
        row-key="id"
        checkable
        border
        :columns="columns"
        :data="students"
        v-model:checked="checked"
      >
        <template #column:action="{ rowData }">
          <u-action type="danger" need-confirm @run="remove(rowData.id)">删除</u-action>
        </template>
      </u-table>
      <p class="tip">列插槽名为 #column:{key}；多选回显依赖 row-key，两者缺一勾选态不会同步。</p>
    </section>

    <section>
      <h3>树形表格 · tree + default-expand-all，子节点取 children</h3>
      <u-table
        tree
        default-expand-all
        row-key="id"
        border
        :columns="treeColumns"
        :data="treeData"
      />
    </section>

    <section>
      <h3>show-index + text-ellipsis · 序号列，超长文本省略后悬浮看全文</h3>
      <u-table
        show-index
        text-ellipsis
        border
        row-key="id"
        style="max-width: 420px"
        :columns="noteColumns"
        :data="notes"
      />
      <p class="tip">非空单元格悬浮约 200ms 都会弹出完整文本，组件不判断是否真被截断。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UAction, UTable, defineTableColumns } from '@veltra/desktop'
import { shallowRef } from 'vue'

const students = shallowRef([
  { id: 1, name: '张三', age: 15, grade: '高一', score: 95 },
  { id: 2, name: '李四', age: 16, grade: '高二', score: 88 },
  { id: 3, name: '王五', age: 17, grade: '高三', score: 92 },
  { id: 4, name: '赵六', age: 16, grade: '高二', score: 76 }
])
const checked = shallowRef<Record<string, any>[]>([])

const columns = defineTableColumns([
  { key: 'name', name: '姓名', width: 100, fixed: 'left' },
  { key: 'age', name: '年龄' },
  { key: 'grade', name: '年级' },
  { key: 'score', name: '分数' },
  { key: 'action', name: '操作', width: 120 }
])

function remove(id: number) {
  students.value = students.value.filter((row) => row.id !== id)
}

const treeColumns = defineTableColumns([
  { key: 'name', name: '名称', width: 200, fixed: 'left' },
  { key: 'role', name: '角色', align: 'center' },
  { key: 'headcount', name: '人数', align: 'center' }
])

const treeData = [
  {
    id: 1,
    name: '技术部',
    role: '部门',
    headcount: 45,
    children: [
      { id: 11, name: '前端组', role: '团队', headcount: 15 },
      { id: 12, name: '后端组', role: '团队', headcount: 20 }
    ]
  },
  { id: 2, name: '产品部', role: '部门', headcount: 20 }
]

const noteColumns = defineTableColumns([
  { key: 'title', name: '标题', width: 140 },
  { key: 'owner', name: '负责人', width: 90 },
  { key: 'remark', name: '备注' }
])

const long = '超长备注文本会被截断为单行省略号，悬浮单元格可查看完整内容。'
const notes = [
  { id: 1, title: '接口联调', owner: '张三', remark: long },
  { id: 2, title: '样式走查', owner: '李四', remark: '短备注' },
  { id: 3, title: '回归测试', owner: '王五', remark: long },
  { id: 4, title: '文档补全', owner: '赵六', remark: '短备注' }
]
</script>
