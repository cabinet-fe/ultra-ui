---
title: Ultra UI 只读表单场景
description: '端到端实现整表只读、个别字段可编辑的表单：UForm 写 readonly 下发只读，给需要开放的控件显式写 readonly=false 解锁，组合控件整项可操作，桌面端 @veltra/desktop 与移动端 @veltra/mobile 写法一致。'
aliases: [只读表单, 局部可编辑, 整表只读, 审批表单, readonly]
keywords:
  [
    UForm,
    UFormItem,
    readonly,
    is-readonly,
    只读表单,
    局部可编辑,
    整表只读,
    解锁字段,
    审批,
    详情页,
    表单只读
  ]
---

# Ultra UI 只读表单场景

`UForm` 的 `readonly` 下发给全部控件；需要开放的个别控件显式写 `readonly=false` 即整项可编辑。本方案用 `UForm` 与表单控件（`@veltra/desktop`，移动端为 `@veltra/mobile`）实现审批页：申请信息整表只读，仅「审批人」可编辑并参与校验。

## 场景

- 何时用本方案：详情 / 审批页整表只读，只开放个别字段（审批人、审批意见、抄送人）。
- 何时不用：全部字段可编辑的新建 / 编辑页，用 `recipes/form.md`。

## 完整示例

入口、桌面端审批页与移动端审批页：

```ts
import { loadTheme } from '@veltra/styles/theme'
import '@veltra/styles/normalize'
// src/main.ts —— 主题必须初始化，否则 --u-* 为空、组件无颜色
import { createApp } from 'vue'

import ApprovalDetail from './views/ApprovalDetail.vue'

loadTheme() // 不传参时应用 lightTheme

createApp(ApprovalDetail).mount('#app')
```

```vue
<!-- src/views/ApprovalDetail.vue -->
<script setup lang="ts">
// 模板组件显式 import，样式随组件自动按需加载
import { UButton, UForm, UInput, USelect, UTextarea } from '@veltra/desktop'
import type { FormExposed } from '@veltra/desktop'
import { reactive, shallowRef } from 'vue'

const formRef = shallowRef<FormExposed>()
const result = shallowRef('未提交')

const approvers = [
  { label: '李四', value: 'lisi' },
  { label: '王五', value: 'wangwu' }
]

const formData = reactive({
  applicant: '张三',
  dept: '研发部',
  reason: '年假三天',
  approver: undefined as string | undefined
})

async function handleSubmit() {
  const valid = await formRef.value?.validate()
  if (!valid) return // 校验失败时已自动滚动到第一条错误提示
  result.value = `已提交：审批人 ${formData.approver}`
}
</script>

<template>
  <!-- 表单整体只读；需要开放的字段显式写 :readonly="false" -->
  <u-form ref="formRef" :model="formData" readonly label-width="90px" :cols="1">
    <u-input label="申请人" field="applicant" />
    <u-input label="部门" field="dept" />
    <u-textarea label="事由" field="reason" :rows="2" />
    <u-select
      label="审批人"
      field="approver"
      :options="approvers"
      :readonly="false"
      :rules="{ required: '请选择审批人' }"
    />
  </u-form>
  <u-button type="primary" @click="handleSubmit">提交</u-button>
  <p>{{ result }}</p>
</template>
```

```vue
<!-- src/views/mobile/ApprovalDetail.vue -->
<script setup lang="ts">
import { UButton, UForm, UInput, USelect } from '@veltra/mobile'
import type { FormExposed } from '@veltra/mobile'
import { reactive, shallowRef } from 'vue'

const formRef = shallowRef<FormExposed>()
const result = shallowRef('未提交')

const approvers = [
  { label: '李四', value: 'lisi' },
  { label: '王五', value: 'wangwu' }
]

const formData = reactive({
  applicant: '张三',
  dept: '研发部',
  approver: undefined as string | undefined
})

async function handleSubmit() {
  const valid = await formRef.value?.validate()
  if (!valid) return
  result.value = `已提交：审批人 ${formData.approver}`
}
</script>

<template>
  <!-- 移动端组件标签用 PascalCase，readonly 的用法与桌面端一致 -->
  <UForm ref="formRef" :model="formData" readonly title="审批信息">
    <UInput field="applicant" label="申请人" />
    <UInput field="dept" label="部门" />
    <USelect
      field="approver"
      label="审批人"
      :options="approvers"
      :readonly="false"
      :rules="{ required: '请选择审批人' }"
    />
  </UForm>
  <UButton type="primary" @click="handleSubmit">提交</UButton>
  <p>{{ result }}</p>
</template>
```

点击「提交」时未选审批人，审批人控件下方显示「请选择审批人」；选中「李四」后提交，页面显示「已提交：审批人 lisi」。

## 要点说明

- `readonly` 的优先级是「控件自身 > `UForm`」：`UForm` 写了 `readonly` 后，控件上写 `:readonly="false"` 即为可编辑；不写则继承表单的只读。内置控件的 `readonly` / `disabled` / `size` 均通过 `useFormControl` 的 props 回退链取值。
- 裸控件（直接写 `field`）上写 `:readonly="false"` 即整项解锁：控件会把自身解析后的 `readonly` 传给自动渲染的表单项，该表单项不带 `is-readonly`——没有只读灰条与次级 label，并保留错误提示位。
- 手写 `UFormItem` 时只需在 `UFormItem` 上写 `:readonly="false"`：位于 `UForm` 内的 `UFormItem` 会将解析后的 `readonly`（及 `disabled` / `size`）下发给内部控件，去掉灰条、恢复错误提示位并同时解锁内部控件。
- 组合控件整项解锁（v2.7.2 起）：`USelect` / `UTreeSelect` / `UDatePicker` / `UTimePicker` / `UCascade` / `UAutoComplete` / `UPalette` / `UCheckboxGroup` / `UMultiSelect` / `UMultiTreeSelect` / `UConditionEditor` / `UCodeEditor` 内部的输入框、复选框、下拉以组合控件自身的 `readonly` 为准，不再继承表单的只读；移动端 `UCheckboxGroup` 同理（v1.5.7 起）。
- 只读字段自动跳过校验：`validate()` 对 `readonly` 为 `true` 的字段自动跳过并清除残留错误，共用编辑/审批表单时无需手动剥离只读字段上的 `rules`。
- 桌面端可编辑字段比只读字段多占一行错误提示位的高度；移动端错误文本出现时才占位。

## 注意事项

> [!WARNING]
>
> - 不要为了开放个别字段去掉 `UForm` 的 `readonly` 再逐个给其余控件写 `readonly`：其余只读字段会失去只读行距，手写也容易漏。保持 `UForm` 的 `readonly`，只给可编辑字段写 `:readonly="false"`。
> - 定制只读表单项样式时写 `.u-form-item.is-readonly`（移动端 `.um-form-item.is-readonly`），不要写 `.u-form.is-readonly .u-form-item__content`：只读的 label 次级色与值的浅色圆角条挂在表单项的 `is-readonly` 上。
> - `UTree` 没有只读态，放在只读表单内仍可勾选节点；需要纯展示时不要设置 `checkable` / `selectable`。
