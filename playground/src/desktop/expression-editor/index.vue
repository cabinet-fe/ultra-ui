<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 输入 @ 唤起变量面板，选中后插入 {变量} chip</h3>
      <u-expression-editor v-model="expression" :variables="variables" />
      <p class="tip">
        值存为 <code>{form.user.name}</code>；点 chip 可原地重选，Backspace 整段删除。
      </p>
    </section>

    <section>
      <h3>rules 校验 · 放进 UForm，空表达式提交时才报错</h3>
      <u-form ref="formRef" :model="form" :cols="1">
        <u-expression-editor
          field="expression"
          label="表达式"
          :variables="variables"
          :rules="{ required: '请填写表达式' }"
        />
      </u-form>
      <div class="row" style="margin-top: 8px">
        <u-button type="primary" size="small" @click="submit">提交</u-button>
        <span class="hint">{{ result }}</span>
      </div>
    </section>

    <section>
      <h3>readonly / selectable-levels · 只读可选中，分支也能被选</h3>
      <u-expression-editor v-model="expression" :variables="variables" readonly />
      <u-expression-editor
        v-model="branch"
        :variables="variables"
        selectable-levels="any"
        style="margin-top: 8px"
      />
      <p class="tip">默认 leaf 只有叶子可选；"any" 下 Enter 直接选中分支本身。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { FormExposed, VariableItem } from '@veltra/desktop'
import { UButton, UExpressionEditor, UForm } from '@veltra/desktop'
import { reactive, shallowRef, useTemplateRef } from 'vue'

const variables: VariableItem[] = [
  {
    label: '用户信息',
    value: 'form.user',
    children: [
      { label: '姓名', value: 'form.user.name' },
      { label: '年龄', value: 'form.user.age' }
    ]
  },
  { label: '部门', value: 'form.department' },
  { label: '当前用户', value: 'system.currentUser' }
]

const expression = shallowRef('你好{form.user.name}，欢迎加入{form.department}')
const branch = shallowRef('整个分支：{form.user}')

const formRef = useTemplateRef<FormExposed>('formRef')
const form = reactive({ expression: '' })
const result = shallowRef('')

async function submit() {
  result.value = (await formRef.value?.validate()) ? '校验通过' : '未通过'
}
</script>
