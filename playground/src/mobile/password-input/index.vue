<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 原生密码框，内置明文切换按钮</h3>
      <UPasswordInput v-model="pwd" placeholder="请输入密码" />
      <p class="tip">内部是原生 type="password"，遮蔽交给系统；v-model 里始终是明文。</p>
    </section>

    <section>
      <h3>clearable · 默认关闭</h3>
      <UPasswordInput v-model="clearPwd" clearable placeholder="clearable 后才有清除按钮" />
    </section>

    <section>
      <h3>嵌入 UFormItem 走行式布局</h3>
      <UFormItem label="登录密码">
        <UPasswordInput v-model="rowPwd" placeholder="请输入密码" />
      </UFormItem>
    </section>

    <section>
      <h3>disabled 与 readonly</h3>
      <div class="stack" style="width: 100%">
        <UPasswordInput v-model="pwd" disabled placeholder="禁用" />
        <UPasswordInput v-model="pwd" readonly />
      </div>
      <p class="tip">
        readonly 落在控件自身：不渲染输入框，密码按掩码输出（UFormItem 的 readonly 只管错误提示）。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UFormItem, UPasswordInput } from '@veltra/mobile'
import { shallowRef } from 'vue'

const pwd = shallowRef('')
const clearPwd = shallowRef('secret')
const rowPwd = shallowRef('')
</script>
