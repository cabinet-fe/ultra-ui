<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 声明 #column:key 插槽的列常驻渲染控件，值原地写回 data</h3>
      <u-table-editor ref="editor" v-model="rows" :columns="columns" border>
        <template #column:name="{ model }">
          <u-input v-bind="model" placeholder="请输入姓名" />
        </template>
        <template #column:age="{ model }">
          <u-number-input v-bind="model" />
        </template>
        <template #column:email="{ model }">
          <u-input v-bind="model" placeholder="请输入邮箱" />
        </template>
      </u-table-editor>
      <p class="tip">未声明插槽的列渲染原始值；行尾操作列内置「删除 / 下插 / 复制」。</p>
    </section>

    <section>
      <h3>新增 / 删除行 · v-model 整体替换数组，validate() 走列的 rules</h3>
      <div class="row">
        <u-button size="small" @click="rows = [...rows, { name: '', age: 18 }]">追加一行</u-button>
        <u-button size="small" @click="rows = rows.slice(0, -1)">删除末行</u-button>
        <u-button size="small" @click="check">校验全表</u-button>
        <span class="hint">共 {{ rows.length }} 行，{{ checked }}</span>
      </div>
      <p class="tip">校验不通过时列名标红并汇总各行错误；未配置 rules 的列不参与校验。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { TableEditorColumn, TableEditorExposed } from '@veltra/desktop'
import { UButton, UInput, UNumberInput, UTableEditor } from '@veltra/desktop'
import { shallowRef, useTemplateRef } from 'vue'

const columns: TableEditorColumn[] = [
  { key: 'name', name: '姓名', width: 200, rules: { required: '请输入姓名' } },
  { key: 'age', name: '年龄', width: 120, rules: { min: [0, '年龄不能小于 0'] } },
  { key: 'email', name: '邮箱', rules: { preset: 'email' } }
]

const rows = shallowRef([
  { name: '张三', age: 18, email: 'zhangsan@example.com' },
  { name: '李四', age: 25, email: 'invalid-email' }
])

const editor = useTemplateRef<TableEditorExposed>('editor')
const checked = shallowRef('未校验')

async function check() {
  checked.value = (await editor.value?.validate()) ? '校验通过' : '存在未通过项'
}
</script>
