<template>
  <div class="demo">
    <section>
      <h3>字段定义 · columns 出表头，#form 里每个 field 与 model 的键一一对应</h3>
      <u-batch-edit
        v-model:data="rows"
        :columns="columns"
        :model="model"
        :actions-props="{ delete: { needConfirm: true } }"
        style="height: 360px"
      >
        <template #form>
          <u-input field="name" label="姓名" :rules="{ required: '请输入姓名' }" />
          <u-number-input field="age" label="年龄" :min="0" :max="120" />
          <u-input field="email" label="邮箱" :rules="{ preset: 'email' }" />
          <u-select field="department" label="部门" :options="departments" />
        </template>
      </u-batch-edit>
      <p class="tip">点行打开右侧面板；不传 saveMethod 时保存直接插入表单值。</p>
    </section>

    <section>
      <h3>提交回写 · saveMethod 收表单副本，返回值替换本次提交内容</h3>
      <u-batch-edit
        v-model:data="savedRows"
        :columns="miniColumns"
        :model="mini"
        :save-method="save"
        style="height: 260px"
      >
        <template #form>
          <u-input field="name" label="姓名" />
        </template>
      </u-batch-edit>
      <p class="tip">
        最近一次保存：{{
          lastSaved ? `${lastSaved.name}（${lastSaved.actionType}）` : '（尚未保存）'
        }}
      </p>
    </section>

    <section>
      <h3>验证失败 · UForm 校验不通过时 saveMethod 不会执行</h3>
      <u-batch-edit
        v-model:data="draftRows"
        :columns="miniColumns"
        :model="draft"
        :save-method="save"
        style="height: 240px"
      >
        <template #form>
          <u-input field="name" label="姓名" :rules="{ required: '请输入姓名' }" />
        </template>
      </u-batch-edit>
      <p class="tip">清空姓名再保存：错误留在字段下方，上面「最近一次保存」不更新。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { BatchEditStates } from '@veltra/desktop'
import { UBatchEdit, UInput, UNumberInput, USelect, defineBatchEditColumns } from '@veltra/desktop'
import { reactive, shallowRef } from 'vue'

const departments = [
  { label: '技术部', value: 'tech' },
  { label: '市场部', value: 'market' },
  { label: '人事部', value: 'hr' }
]

const columns = defineBatchEditColumns([
  { name: '姓名', key: 'name', width: 140 },
  { name: '年龄', key: 'age', width: 100 },
  { name: '邮箱', key: 'email' },
  { name: '部门', key: 'department' }
])
const miniColumns = defineBatchEditColumns([{ name: '姓名', key: 'name' }])

const rows = shallowRef([
  { id: 1, name: '张三', age: 28, email: 'zhangsan@example.com', department: 'tech' },
  { id: 2, name: '李四', age: 34, email: 'lisi@example.com', department: 'market' }
])
const model = reactive({ name: '', age: undefined, email: '', department: 'tech' })

const savedRows = shallowRef([{ id: 1, name: '张三' }])
const mini = reactive({ name: '' })
const draftRows = shallowRef([{ id: 1, name: '' }])
const draft = reactive({ name: '' })

const lastSaved = shallowRef<Record<string, any>>()

/** 仅在 UForm 校验通过后调用；返回值非空则用它替换提交内容 */
function save(item: Record<string, any>, actionType: BatchEditStates['formActionType']) {
  const record = { ...item, id: item.id ?? Date.now() }
  lastSaved.value = { ...record, actionType }
  return record
}
</script>
