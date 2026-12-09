<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 原生密码框，v-model 始终是明文</h3>
      <div class="row">
        <u-password-input v-model="pwd" placeholder="请输入密码" style="width: 260px" />
        <span class="hint">当前值：{{ pwd }}</span>
      </div>
      <p class="tip">内部是原生 type="password"，右侧眼睛切换明文，密码管理器可识别填充。</p>
    </section>

    <section>
      <h3>登录表单 · 账号框 autocomplete="username"，密码框默认 current-password</h3>
      <u-form :model="login" :cols="1" label-width="60px" style="max-width: 320px">
        <u-input label="账号" field="account" autocomplete="username" />
        <u-password-input label="密码" field="password" />
      </u-form>
      <p class="tip">
        UForm 渲染的是原生 form；注册 / 改密页给密码框传 autocomplete="new-password"。
      </p>
    </section>

    <section>
      <h3>clearable · 悬停且有值时出现清除按钮（默认关闭）</h3>
      <u-password-input v-model="pwd2" clearable style="width: 260px" />
      <p class="tip">清除图标与显示切换同处右侧，可同时存在，互不吞点击。</p>
    </section>

    <section>
      <h3>size 三档尺寸</h3>
      <div class="row">
        <u-password-input v-model="pwd" size="small" style="width: 160px" />
        <u-password-input v-model="pwd" style="width: 160px" />
        <u-password-input v-model="pwd" size="large" style="width: 160px" />
      </div>
    </section>

    <section>
      <h3>disabled / readonly</h3>
      <div class="row">
        <u-password-input v-model="pwd" disabled style="width: 200px" />
        <u-password-input v-model="pwd" readonly style="width: 200px" />
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UForm, UInput, UPasswordInput } from '@veltra/desktop'
import { reactive, shallowRef } from 'vue'

const pwd = shallowRef('secret')
const pwd2 = shallowRef('abc123')
const login = reactive({ account: '', password: '' })
</script>
