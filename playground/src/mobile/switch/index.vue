<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑定布尔值</h3>
      <div class="row">
        <USwitch v-model="on" />
        <span class="hint">当前值：{{ on }}</span>
      </div>
    </section>

    <section>
      <h3>activeText / inactiveText</h3>
      <div class="row">
        <USwitch v-model="notify" active-text="开启" inactive-text="关闭" />
      </div>
    </section>

    <section>
      <h3>表单内用 field，label 走行式布局</h3>
      <UForm :model="form">
        <USwitch field="push" label="消息推送" />
        <USwitch field="wifiOnly" label="仅 Wi-Fi 下载" />
      </UForm>
      <p class="tip">readonly 只拦截点击、外观保持不变；表单整体只读时由 UForm readonly 下发。</p>
    </section>

    <section>
      <h3>disabled</h3>
      <div class="row">
        <USwitch :model-value="true" disabled />
        <USwitch :model-value="false" disabled />
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UForm, USwitch } from '@veltra/mobile'
import { reactive, shallowRef } from 'vue'

const on = shallowRef(true)
const notify = shallowRef(false)
const form = reactive({ push: true, wifiOnly: false })
</script>
