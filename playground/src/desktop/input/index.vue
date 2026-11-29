<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑定字符串</h3>
      <div class="row">
        <u-input v-model="title" style="width: 240px" />
        <span class="hint">当前值：{{ title }}</span>
      </div>
    </section>

    <section>
      <h3>prefix / suffix 前后缀，clearable 悬停且有值时显示清空</h3>
      <div class="row">
        <u-input v-model="price" prefix="¥" suffix="元" style="width: 200px" />
        <u-input v-model="keyword" clearable placeholder="可清空" style="width: 200px" />
      </div>
    </section>

    <section>
      <h3>size 三档尺寸，配合 disabled / readonly</h3>
      <div class="row">
        <u-input v-model="title" size="small" style="width: 140px" />
        <u-input v-model="title" size="large" style="width: 140px" />
        <u-input v-model="title" disabled style="width: 140px" />
        <u-input v-model="title" readonly style="width: 140px" />
      </div>
      <p class="tip">readonly 渲染为纯文本（表单只读态），不再输出可聚焦的 input 元素。</p>
    </section>

    <section>
      <h3>pattern · 只放行匹配正则的输入（此处只允许数字）</h3>
      <u-input v-model="amount" :pattern="/^\d*$/" style="width: 200px" />
      <p class="tip">不匹配的键入不写入 v-model（输入框会短暂显示原字符，失焦时回滚）。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UInput } from '@veltra/desktop'
import { shallowRef } from 'vue'

const title = shallowRef('Ultra UI')
const price = shallowRef('128')
const keyword = shallowRef('超时重试')
const amount = shallowRef('2026')
</script>
