<template>
  <div class="demo">
    <section>
      <h3>基础用法</h3>
      <div class="row">
        <UAvatar :src="img" alt="头像"> 图 </UAvatar>
        <UAvatar src="/not-exists.png"> 坏图回退 </UAvatar>
        <UAvatar>吴</UAvatar>
        <UAvatar>Veltra</UAvatar>
      </div>
      <p class="tip">图片加载失败时回退到默认插槽文字。</p>
    </section>

    <section>
      <h3>形状与尺寸</h3>
      <div class="row">
        <UAvatar shape="circle">圆</UAvatar>
        <UAvatar shape="round">圆角</UAvatar>
        <UAvatar size="small">小</UAvatar>
        <UAvatar size="default">中</UAvatar>
        <UAvatar size="large">大</UAvatar>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UAvatar } from '@veltra/mobile'

// 内联 SVG，避免演示页依赖外部图片
const img = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="royalblue"/><circle cx="32" cy="24" r="10" fill="white"/><path d="M12 58c2-12 10-17 20-17s18 5 20 17z" fill="white"/></svg>'
)}`
</script>
