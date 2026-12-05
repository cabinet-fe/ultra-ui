<template>
  <div class="demo">
    <section>
      <h3>基础用法 · percentage 0~100（越界自动钳制）</h3>
      <UProgress :percentage="40" style="margin-bottom: 8px" />
      <UProgress :percentage="3" />
      <p class="tip">文本固定居中于轨道，跨填充边界分色，进度很小时也不会被裁掉。</p>
    </section>

    <section>
      <h3>type · 语义色，或传函数按进度取色</h3>
      <div class="stack">
        <UProgress type="success" :percentage="70" />
        <UProgress :type="getType" :percentage="percentage" />
      </div>
      <p class="tip">type 可传函数 (percentage) => ColorType，入参是钳制后的 0~100，随进度变色。</p>
    </section>

    <section>
      <h3>circle / size · 环形进度</h3>
      <div class="row">
        <UProgress circle :size="72" :percentage="60" />
        <UProgress circle :size="72" type="success" :percentage="percentage" />
        <UProgress circle :size="72" type="warning" :percentage="percentage" />
        <UButton size="small" @click="percentage = Math.min(100, percentage + 20)">
          进度 +20
        </UButton>
      </div>
      <p class="tip">size 只对 circle 生效；不传时取 --um-progress-circle。</p>
    </section>

    <section>
      <h3>默认插槽 · 拿到 { percentage, type } 自定义文本</h3>
      <UProgress :percentage="percentage" :type="getType">
        <template #default="{ percentage: p }">
          {{ p }}%<span v-if="p >= 90"> · 内存严重不足</span>
        </template>
      </UProgress>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, UProgress } from '@veltra/mobile'
import type { ColorType } from '@veltra/utils'
import { shallowRef } from 'vue'

const percentage = shallowRef(40)

const getType = (p: number): ColorType => (p < 70 ? 'success' : p < 90 ? 'warning' : 'danger')
</script>
