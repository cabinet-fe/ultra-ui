<template>
  <div class="demo">
    <section>
      <h3>基础 / 文字 / 尺寸 · 两侧文案与 size</h3>
      <div class="row">
        <u-switch v-model="enabled" />
        <u-switch v-model="enabled" active-text="开" inactive-text="关" />
        <u-switch v-model="enabled" size="large" />
      </div>
      <p class="tip">当前值：{{ enabled }}</p>
    </section>

    <section>
      <h3>disabled / readonly · 禁用灰化，只读保持正常外观不可改</h3>
      <div class="row">
        <u-switch :model-value="true" disabled />
        <u-switch :model-value="false" disabled />
        <u-switch :model-value="true" readonly />
      </div>
      <p class="tip">两者都不响应点击；readonly 用于表单只读回显，disabled 表示业务上不可用。</p>
    </section>

    <section>
      <h3>在表单中 · field 绑字段，label 与校验由 form 接管</h3>
      <u-form :model="form" label-width="90px">
        <u-switch field="enabled" label="启用状态" />
        <u-switch field="notify" label="推送通知" active-text="开" inactive-text="关" />
      </u-form>
      <p class="tip">启用：{{ form.enabled }} / 通知：{{ form.notify }}</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UForm, USwitch } from '@veltra/desktop'
import { reactive, shallowRef } from 'vue'

const enabled = shallowRef(true)
const form = reactive({ enabled: true, notify: false })
</script>
