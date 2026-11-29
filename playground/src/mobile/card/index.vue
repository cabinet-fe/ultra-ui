<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 卡片只是带内边距的容器</h3>
      <UCard>
        <UText as="main-title">订单概览</UText>
        <UText>今日新增 12 笔，待处理 3 笔，已完成 128 笔。</UText>
        <UDivider />
        <USpace>
          <UButton size="small" type="primary">查看详情</UButton>
          <UButton size="small">忽略</UButton>
        </USpace>
      </UCard>
    </section>

    <section>
      <h3>integrate · 去掉阴影嵌入页面背景</h3>
      <UCard integrate>
        <UText as="title">integrate 形态</UText>
        <UText>适合作为分区容器，不再浮起。</UText>
      </UCard>
    </section>

    <section>
      <h3>size / width · 内边距密度与宽度</h3>
      <div class="stack">
        <UCard size="small" width="100%">
          <UText as="sub-title">small · width 100%</UText>
          <UText additional>辅助说明文字，展示小尺寸密度。</UText>
        </UCard>
        <UCard size="large">
          <UText as="title">large 密度</UText>
          <UText>更大的内边距，适合首屏内容卡片。</UText>
        </UCard>
      </div>
      <p class="tip">
        移动端卡片没有 header/content/action 子区块，size 只改内边距密度（8 / 12 / 16）。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, UCard, UDivider, USpace, UText } from '@veltra/mobile'
</script>
