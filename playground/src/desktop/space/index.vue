<template>
  <div class="demo">
    <section>
      <h3>size · 档位走主题间距，数字为固定 px</h3>
      <div class="stack">
        <u-space size="small">
          <u-tag v-for="i of 3" :key="i">小间距</u-tag>
        </u-space>
        <u-space>
          <u-tag v-for="i of 3" :key="i">默认间距</u-tag>
        </u-space>
        <u-space :size="24">
          <u-tag v-for="i of 3" :key="i">固定 24px</u-tag>
        </u-space>
      </div>
    </section>

    <section>
      <h3>direction / align · 纵向排列与交叉轴对齐</h3>
      <div class="row" style="gap: 40px">
        <u-space direction="vertical">
          <span>垂直排列</span>
          <u-button>按钮</u-button>
          <u-tag>标签</u-tag>
        </u-space>
        <u-space align="baseline">
          <span style="font-size: 24px">大字</span>
          <span>基线对齐</span>
          <u-tag>标签</u-tag>
        </u-space>
      </div>
    </section>

    <section>
      <h3>wrap · 横向空间不足时换行</h3>
      <u-space wrap>
        <u-tag v-for="i of 12" :key="i">标签 {{ i }}</u-tag>
      </u-space>
      <p class="tip">
        wrap 只在 direction 为 horizontal 时生效；size 传 [水平, 垂直] 可单独控制换行行距。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, USpace, UTag } from '@veltra/desktop'
</script>
