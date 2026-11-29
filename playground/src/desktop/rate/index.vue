<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑定分值，默认 5 颗星</h3>
      <div class="row">
        <u-rate v-model="value" />
        <span>当前 {{ value }} 分</span>
      </div>
    </section>

    <section>
      <h3>allow-half / count · 半星与星数</h3>
      <div class="row">
        <u-rate v-model="half" allow-half />
        <u-rate v-model="six" :count="6" />
      </div>
      <p class="tip">allow-half 时步长 0.5，点击星左侧取半星；支持方向键微调。</p>
    </section>

    <section>
      <h3>character / color · 自定义字符与选中色</h3>
      <div class="row">
        <u-rate v-model="like" character="好" />
        <u-rate v-model="heart" color="#e63946" :count="6" />
      </div>
      <p class="tip">传 character 后不再渲染星形图标；color 不传时取主题 warning 色。</p>
    </section>

    <section>
      <h3>readonly / disabled · 仅展示与禁用</h3>
      <div class="row">
        <u-rate :model-value="4" readonly />
        <u-rate :model-value="2" disabled />
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { URate } from '@veltra/desktop'
import { shallowRef } from 'vue'

const value = shallowRef(3)
const half = shallowRef(2.5)
const six = shallowRef(4)
const like = shallowRef(4)
const heart = shallowRef(5)
</script>
