<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 始终是明文，组件只负责遮蔽显示</h3>
      <div class="row">
        <u-password-input v-model="pwd" placeholder="请输入密码" style="width: 260px" />
        <span class="hint">当前值：{{ pwd }}</span>
      </div>
      <p class="tip">右侧眼睛只切换显示，v-model 始终是明文。</p>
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
import { UPasswordInput } from '@veltra/desktop'
import { shallowRef } from 'vue'

const pwd = shallowRef('secret')
const pwd2 = shallowRef('abc123')
</script>
