<template>
  <div class="demo">
    <section>
      <h3>cols · 两栏 / 三栏（字符串与数组写法等价）</h3>
      <u-layout cols="180px 1fr" style="height: 120px; margin-bottom: 12px">
        <div :style="cell">180px</div>
        <div :style="cell">1fr</div>
      </u-layout>
      <u-layout :cols="['60px', '180px', '1fr']" style="height: 120px">
        <div :style="cell">60px</div>
        <div :style="cell">180px</div>
        <div :style="cell">1fr</div>
      </u-layout>
      <p class="tip">插槽里每个直接子元素占一列；子元素渲染 0 个或多个根节点会挤动后续列。</p>
    </section>

    <section>
      <h3>resizable · 拖拽调节列宽</h3>
      <u-layout
        cols="300px 1fr 300px"
        resizable
        :col-min-sizes="[120, 120, 120]"
        style="height: 160px"
      >
        <div :style="cell">300px（最小 120）</div>
        <div :style="cell">1fr（最小 120）</div>
        <div :style="cell">300px（最小 120）</div>
      </u-layout>
      <p class="tip">resizable 时列间距固定 10px（忽略 gap），且必须传 cols 才会渲染拖拽手柄。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { ULayout } from '@veltra/desktop'

const cell =
  'display: flex; align-items: center; justify-content: center; border-radius: var(--u-radius-default); background: rgba(var(--u-color-primary-rgb), 0.1); color: var(--u-text-color-main);'
</script>
