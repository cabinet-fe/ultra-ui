<template>
  <div class="demo">
    <section>
      <h3>cols · 固定列数（数字）</h3>
      <u-grid :cols="3" gap="8">
        <div v-for="i of 6" :key="i" :style="cell">{{ i }}</div>
      </u-grid>
      <p class="tip">cols 是数字时列数固定；不传 cols 则没有栅格模板，等价单列流式布局。</p>
    </section>

    <section>
      <h3>cols · 基于容器宽度的响应式列数</h3>
      <u-grid :cols="{ xs: 2, sm: 3, md: 4, lg: 6 }" gap="8">
        <div v-for="i of 6" :key="i" :style="cell">{{ i }}</div>
      </u-grid>
      <p class="tip">断点按 UGrid 自身宽度计算，与视口无关。</p>
    </section>

    <section>
      <h3>UGridItem · span 跨列</h3>
      <u-grid :cols="3" gap="8">
        <u-grid-item v-for="i of 4" :key="i" :span="i === 1 ? 'full' : 1" :style="cell">
          {{ i === 1 ? 'span="full"' : i }}
        </u-grid-item>
      </u-grid>
      <p class="tip">UGridItem 只能放在 UGrid 内（否则控制台报错并失效）。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UGrid, UGridItem } from '@veltra/desktop'

const cell =
  'padding: 12px 0; text-align: center; border-radius: var(--u-radius-default); background: rgba(var(--u-color-primary-rgb), 0.1); color: var(--u-text-color-main);'
</script>
