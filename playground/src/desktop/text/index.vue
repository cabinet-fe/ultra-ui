<template>
  <div class="demo">
    <section>
      <h3>as · 预设排版角色（默认 content 正文）</h3>
      <div class="stack">
        <u-text as="main-title">主标题 main-title</u-text>
        <u-text as="title">标题 title</u-text>
        <u-text as="sub-title">副标题 sub-title</u-text>
        <u-text as="content">正文 content</u-text>
        <u-text as="additional">辅助说明 additional</u-text>
      </div>
    </section>

    <section>
      <h3>bold / underline / deleted / italic / fontSize</h3>
      <div class="stack">
        <u-text bold>加粗</u-text>
        <u-text underline>下划线</u-text>
        <u-text deleted>删除线</u-text>
        <u-text italic>斜体</u-text>
        <u-text :font-size="20">fontSize 覆盖预设字号</u-text>
      </div>
    </section>

    <section>
      <h3>highlight · 命中词渲染为 mark</h3>
      <div class="stack">
        <u-text highlight="长段落">
          这是一个长段落，用于演示关键词高亮，另一个长段落也会被命中。
        </u-text>
        <u-text :highlight="['订单', '金额']">订单金额与订单状态</u-text>
      </div>
      <p class="tip">只处理文本节点：插槽里放组件或标签会被丢弃，highlight 请配纯文本使用。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UText } from '@veltra/desktop'
</script>
