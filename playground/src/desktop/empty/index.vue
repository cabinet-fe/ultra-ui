<template>
  <div class="demo">
    <section>
      <h3>基础 · text / size 可覆盖默认「暂无数据」与 48px 图标</h3>
      <div class="row">
        <u-empty />
        <u-empty text="没有匹配的记录" :size="32" />
      </div>
    </section>

    <section>
      <h3>block · 撑满父容器并水平垂直居中</h3>
      <div style="height: 180px; border: 1px dashed var(--u-border-color)">
        <u-empty block text="列表为空" />
      </div>
      <p class="tip">默认 inline-block，只有父容器高度确定时 block 才看得出居中。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UEmpty } from '@veltra/desktop'
</script>
