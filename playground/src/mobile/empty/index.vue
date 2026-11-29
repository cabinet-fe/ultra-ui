<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 无数据占位</h3>
      <UEmpty />
    </section>

    <section>
      <h3>text · 自定义文案</h3>
      <UEmpty text="还没有订单，去逛逛吧" />
    </section>

    <section>
      <h3>size · 图标尺寸（数字为 px）</h3>
      <div class="row" style="align-items: flex-end">
        <UEmpty :size="32" text="32" />
        <UEmpty :size="48" text="48（默认）" />
        <UEmpty :size="64" text="64" />
      </div>
      <p class="tip">size 只作用于图标，文案固定为次字号。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UEmpty } from '@veltra/mobile'
</script>
