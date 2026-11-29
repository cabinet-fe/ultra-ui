<template>
  <div class="demo">
    <section>
      <h3>综合表单 · field 绑字段，label / 校验由 form 统一接管</h3>
      <div class="row">
        <u-segment v-model="labelPosition" :items="positions" size="small" />
        <u-switch v-model="showModified" active-text="显示变更前" />
      </div>

      <u-form
        ref="formRef"
        :model="form"
        :label-position="labelPosition"
        :show-modified="showModified"
        label-width="90px"
        style="margin-top: 12px"
      >
        <u-input
          label="用户名"
          field="username"
          :rules="{ required: true, minLen: [2, '至少 2 个字符'] }"
        />
        <u-number-input label="年龄" field="age" :min="0" :max="150" />
        <u-select label="城市" field="city" :options="cities" clearable />
        <u-switch label="启用" field="enabled" />
        <u-checkbox
          label="同意协议"
          field="agree"
          :rules="{ validator: (v) => (v ? '' : '请先同意协议') }"
        />
        <u-date-picker label="入职日期" field="hiredAt" clearable />
        <u-textarea label="备注" field="remark" span="full" :rows="3" :maxlength="200" show-count />
      </u-form>

      <div class="row" style="margin-top: 12px">
        <u-button type="primary" @click="validate">校验</u-button>
        <u-button @click="formRef?.reset()">重置</u-button>
      </div>
      <p class="tip">
        校验结果：{{ result }}。reset 回到 model 引用最近一次变更时的快照并清空错误。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { FormExposed } from '@veltra/desktop'
import {
  UButton,
  UCheckbox,
  UDatePicker,
  UForm,
  UInput,
  UNumberInput,
  USegment,
  USelect,
  USwitch,
  UTextarea
} from '@veltra/desktop'
import { reactive, shallowRef, useTemplateRef } from 'vue'

const formRef = useTemplateRef<FormExposed>('formRef')
const labelPosition = shallowRef<'left' | 'top'>('left')
const showModified = shallowRef(false)
const result = shallowRef('未校验')

const positions = [
  { label: '左侧', value: 'left' },
  { label: '顶部', value: 'top' }
]

const cities = [
  { label: '北京', value: 'beijing' },
  { label: '上海', value: 'shanghai' }
]

const form = reactive<Record<string, any>>({
  username: '',
  age: 18,
  city: '',
  enabled: true,
  agree: false,
  hiredAt: '',
  remark: ''
})

async function validate() {
  result.value = (await formRef.value?.validate()) ? '通过' : '有字段未通过'
}
</script>
