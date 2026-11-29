<template>
  <div class="demo">
    <section>
      <h3>单独使用 · label 左、控件右的行式布局（只排版，不做校验）</h3>
      <UFormItem label="用户名">
        <UInput v-model="name" placeholder="请输入用户名" />
      </UFormItem>
      <UFormItem label="城市">
        <USelect v-model="city" :options="cities" />
      </UFormItem>
      <p class="tip">要校验需套 UForm 并传 field，见下一节。</p>
    </section>

    <section>
      <h3>label-position / label-width / #label 插槽</h3>
      <UFormItem label="备注" label-position="top">
        <UTextarea v-model="remark" :rows="2" placeholder="长控件建议 label 在上方" />
      </UFormItem>
      <UFormItem label="地址" :label-width="64">
        <UInput v-model="address" placeholder="固定 label 宽度便于对齐" />
      </UFormItem>
      <UFormItem>
        <template #label>自定义标签</template>
        <UInput v-model="custom" placeholder="label 走插槽" />
      </UFormItem>
    </section>

    <section>
      <h3>校验 · rules 写在 UFormItem 上，required 自动在 label 前加 *</h3>
      <UForm ref="formRef" :model="model">
        <UFormItem label="邮箱" field="email" :rules="{ required: true, preset: 'email' }">
          <UInput v-model="model.email" placeholder="请输入邮箱" />
        </UFormItem>
        <UFormItem
          label="密码"
          field="password"
          :rules="{ required: '请输入密码', minLen: [6, '密码至少 6 位'] }"
        >
          <UPasswordInput v-model="model.password" placeholder="请输入密码" />
        </UFormItem>
      </UForm>
      <div class="row" style="margin-top: 12px">
        <UButton type="primary" @click="validate">校验</UButton>
        <UButton text @click="formRef?.clearValidate()">清除</UButton>
        <span>结果：{{ result }}</span>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { FormExposed } from '@veltra/mobile'
import {
  UButton,
  UForm,
  UFormItem,
  UInput,
  UPasswordInput,
  USelect,
  UTextarea
} from '@veltra/mobile'
import { reactive, shallowRef } from 'vue'

const formRef = shallowRef<FormExposed>()
const model = reactive({ email: '', password: '' })
const result = shallowRef('未校验')

const name = shallowRef('')
const city = shallowRef('beijing')
const remark = shallowRef('')
const address = shallowRef('')
const custom = shallowRef('')

const cities = [
  { label: '北京', value: 'beijing' },
  { label: '上海', value: 'shanghai' }
]

async function validate() {
  result.value = (await formRef.value?.validate()) ? '通过' : '未通过'
}
</script>
