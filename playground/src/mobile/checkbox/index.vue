<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑定布尔值</h3>
      <div class="stack">
        <UCheckbox v-model="agree">同意用户协议</UCheckbox>
        <UCheckbox v-model="checked" indeterminate>半选（indeterminate）</UCheckbox>
      </div>
      <p class="tip">indeterminate 只改外观，真实勾选状态始终由 v-model 决定。</p>
    </section>

    <section>
      <h3>disabled / readonly</h3>
      <div class="stack">
        <UCheckbox :model-value="true" disabled>禁用·已选</UCheckbox>
        <UCheckbox :model-value="false" disabled>禁用·未选</UCheckbox>
        <UCheckbox :model-value="true" readonly>只读·已选</UCheckbox>
      </div>
    </section>

    <section>
      <h3>表单内用 field 取值，不要同时写 v-model</h3>
      <UForm :model="form">
        <UCheckbox field="remember" label="记住登录">30 天内免登录</UCheckbox>
      </UForm>
      <p class="tip">UForm 只认 field：漏写 field 时该值不会进入 model，校验也拿不到。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UCheckbox, UForm } from '@veltra/mobile'
import { reactive, shallowRef } from 'vue'

const agree = shallowRef(false)
const checked = shallowRef(false)
const form = reactive({ remember: false })
</script>
