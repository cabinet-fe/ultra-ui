<template>
  <div class="demo">
    <section>
      <h3>size · 档位 token 或数字 px</h3>
      <div class="stack">
        <USpace size="small">
          <UButton size="small">小间距</UButton>
          <UButton size="small">按钮</UButton>
        </USpace>
        <USpace>
          <UButton>默认 12px</UButton>
          <UButton>按钮</UButton>
        </USpace>
        <USpace :size="24">
          <UTag>自定义 24px</UTag>
          <UTag>标签</UTag>
        </USpace>
      </div>
      <p class="tip">small / default / large = 8 / 12 / 16px；二元组 [水平, 垂直] 分别设间距。</p>
    </section>

    <section>
      <h3>direction / align · 竖向排列与交叉轴对齐</h3>
      <USpace direction="vertical" align="start">
        <UText as="title">垂直排列</UText>
        <UText>交叉轴起始对齐（align=start）。</UText>
        <UButton size="small">按钮</UButton>
      </USpace>
      <USpace align="baseline">
        <span style="font-size: 24px">大字</span>
        <span>基线对齐</span>
      </USpace>
    </section>

    <section>
      <h3>wrap · 仅水平方向可换行</h3>
      <USpace wrap>
        <UTag v-for="i in 8" :key="i">标签 {{ i }}</UTag>
      </USpace>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, USpace, UTag, UText } from '@veltra/mobile'
</script>
