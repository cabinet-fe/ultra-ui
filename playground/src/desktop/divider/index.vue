<template>
  <div class="demo">
    <section>
      <h3>水平 · 默认分割线与文本行之间留出 margin</h3>
      <div>
        <p>春江潮水连海平，海上明月共潮生。</p>
        <u-divider />
        <p>滟滟随波千万里，何处春江无月明。</p>
      </div>
    </section>

    <section>
      <h3>默认插槽 · 文字位置由 align 控制（仅水平方向生效）</h3>
      <div>
        <u-divider>居中</u-divider>
        <u-divider align="left">左对齐</u-divider>
        <u-divider align="right">右对齐</u-divider>
      </div>
    </section>

    <section>
      <h3>direction / dashed · 垂直分割线与虚线</h3>
      <div class="row" style="margin-bottom: 12px">
        <span>文本</span>
        <u-divider direction="vertical" />
        <u-button size="small">按钮</u-button>
        <u-divider direction="vertical" dashed />
        <a href="#/desktop/divider/index">链接</a>
      </div>
      <u-divider dashed>虚线分割线</u-divider>
      <p class="tip">direction=vertical 时高度跟行高（1em）走，align 不生效。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, UDivider } from '@veltra/desktop'
</script>
