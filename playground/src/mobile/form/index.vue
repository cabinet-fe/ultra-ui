<template>
  <div class="demo">
    <section>
      <h3>代表性表单 · field 绑定 model 字段，rules 声明校验，ref 调 validate / reset</h3>
      <UForm ref="formRef" :model="model" title="收货信息">
        <UInput
          field="name"
          label="收货人"
          placeholder="请输入姓名"
          :rules="{ required: '请输入收货人' }"
        />
        <UNumberInput field="count" label="数量" :step="1" :rules="{ min: [1, '数量至少为 1'] }" />
        <USelect field="city" label="城市" :options="cities" :rules="{ required: true }" />
        <USwitch field="express" label="加急配送" />
        <UTextarea
          field="remark"
          label="备注"
          placeholder="选填"
          :rules="{ maxLen: [20, '备注最多 20 字'] }"
        />
      </UForm>
      <div class="row" style="margin-top: 12px">
        <UButton type="primary" @click="submit">提交</UButton>
        <UButton @click="reset">重置</UButton>
      </div>
      <p class="tip">校验结果：{{ result }}</p>
      <p class="tip">
        有坑：reset 回到 model 引用最近一次变更时的快照，不是清空 —— 要换回后端数据请替换 model
        引用。label 宽度用 label-width，长控件整表 label-position="top"。
      </p>
    </section>

    <section>
      <h3>只读表单 + 局部可编辑 · 表单 readonly，个别字段显式 :readonly="false"</h3>
      <UForm :model="approval" readonly title="审批信息">
        <UInput field="applicant" label="申请人" />
        <USelect field="dept" label="部门" :options="departments" />
        <UCheckboxGroup field="cc" label="抄送" :items="departments" :readonly="false" />
        <UInput field="opinion" label="审批意见" :readonly="false" />
      </UForm>
      <p class="tip">可编辑字段恢复主文字 label，复选框照常可勾选。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { FormExposed } from '@veltra/mobile'
import {
  UButton,
  UCheckboxGroup,
  UForm,
  UInput,
  UNumberInput,
  USelect,
  USwitch,
  UTextarea
} from '@veltra/mobile'
import { reactive, shallowRef } from 'vue'

const formRef = shallowRef<FormExposed>()
const result = shallowRef('未校验')

const model = reactive({
  name: '',
  count: 1 as number | undefined,
  city: undefined as string | undefined,
  express: false,
  remark: ''
})

const cities = [
  { label: '北京', value: 'beijing' },
  { label: '上海', value: 'shanghai' },
  { label: '深圳', value: 'shenzhen' }
]

const departments = [
  { label: '研发部', value: 'rd' },
  { label: '市场部', value: 'market' }
]

const approval = reactive({ applicant: '张三', dept: 'rd', cc: [] as string[], opinion: '' })

async function submit() {
  result.value = (await formRef.value?.validate()) ? '通过' : '未通过'
}

function reset() {
  formRef.value?.reset()
  result.value = '未校验'
}
</script>
