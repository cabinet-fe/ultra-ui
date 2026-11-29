<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 水平分割线</h3>
      <p style="margin: 0">春江潮水连海平，海上明月共潮生。</p>
      <UDivider />
      <p style="margin: 0">滟滟随波千万里，何处春江无月明。</p>
    </section>

    <section>
      <h3>默认插槽文字 + align · 左 / 中 / 右</h3>
      <div class="stack">
        <UDivider>默认居中</UDivider>
        <UDivider align="left">左对齐</UDivider>
        <UDivider align="right">右对齐</UDivider>
      </div>
    </section>

    <section>
      <h3>direction="vertical" / dashed · 行内竖线与虚线</h3>
      <div class="row">
        <span>文本</span>
        <UDivider direction="vertical" />
        <UButton size="small">按钮</UButton>
        <UDivider direction="vertical" dashed />
        <span>链接</span>
      </div>
      <UDivider dashed>虚线分割线</UDivider>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, UDivider } from '@veltra/mobile'
</script>
