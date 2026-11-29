<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 行内键帽，插在任意文案里</h3>
      <div class="stack">
        <p>按下 <u-kbd>Ctrl + S</u-kbd> 保存</p>
        <p>按下 <u-kbd>⌘</u-kbd> + <u-kbd>K</u-kbd> 打开命令面板</p>
        <p><u-kbd>Esc</u-kbd> 关闭浮层</p>
      </div>
    </section>

    <section>
      <h3>组合键 · 每个键位一个 UKbd，用 + 连接</h3>
      <div class="stack">
        <p><u-kbd>Ctrl</u-kbd> + <u-kbd>Shift</u-kbd> + <u-kbd>I</u-kbd> 打开开发者工具</p>
        <p><u-kbd>Ctrl</u-kbd> + <u-kbd>Alt</u-kbd> + <u-kbd>Del</u-kbd></p>
      </div>
      <p class="tip">UKbd 无 props，只渲染键帽样式；"+" 与键名大小写由文案自行书写。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UKbd } from '@veltra/desktop'
</script>
