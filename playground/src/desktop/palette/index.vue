<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑定颜色串，点击展开调色盘</h3>
      <div class="row">
        <u-palette v-model="color" />
        <span>{{ color }}</span>
      </div>
      <p class="tip">值格式为 #RRGGBB 或 #RRGGBBAA；点击「清除」回写空串。</p>
    </section>

    <section>
      <h3>size / disabled · 尺寸与禁展开</h3>
      <div class="row">
        <u-palette :model-value="color" size="small" />
        <u-palette :model-value="color" size="default" />
        <u-palette :model-value="color" size="large" />
        <u-palette v-model="color" disabled />
      </div>
      <p class="tip">
        disabled 与 readonly 都只是禁止展开调色盘，本身没有禁用样式，需外层自行置灰。
      </p>
    </section>

    <section>
      <h3>change · 只在用户拖动/输入时触发</h3>
      <div class="row">
        <u-palette v-model="picked" @change="(value) => (last = value)" />
        <span>最近一次改动：{{ last || '无' }}</span>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UPalette } from '@veltra/desktop'
import { shallowRef } from 'vue'

const color = shallowRef('#2563eb')
const picked = shallowRef('#16a34a')
const last = shallowRef('')
</script>
