<template>
  <div class="demo">
    <section>
      <h3>src · 图片；未传或加载失败回退默认插槽</h3>
      <div class="row">
        <u-avatar :src="img" alt="默认头像">图</u-avatar>
        <u-avatar src="/not-exists.png">坏图回退</u-avatar>
        <u-avatar>吴</u-avatar>
        <u-avatar>Veltra</u-avatar>
      </div>
      <p class="tip">图片加载失败（error 事件）后自动展示插槽文字。</p>
    </section>

    <section>
      <h3>shape / size · circle 为默认形状</h3>
      <div class="row">
        <u-avatar shape="circle">圆</u-avatar>
        <u-avatar shape="round">圆角</u-avatar>
        <u-avatar size="small">小</u-avatar>
        <u-avatar size="default">中</u-avatar>
        <u-avatar size="large">大</u-avatar>
      </div>
    </section>

    <section>
      <h3>UAvatarGroup · max 超出部分收起为 +N</h3>
      <div class="row">
        <u-avatar-group>
          <u-avatar v-for="name of names" :key="name">{{ name }}</u-avatar>
        </u-avatar-group>
        <u-avatar-group :max="3">
          <u-avatar v-for="name of names" :key="name">{{ name }}</u-avatar>
        </u-avatar-group>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UAvatar, UAvatarGroup } from '@veltra/desktop'

// 内联 SVG，避免演示页依赖外部图片
const img = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="royalblue"/><circle cx="32" cy="24" r="10" fill="white"/><path d="M12 58c2-12 10-17 20-17s18 5 20 17z" fill="white"/></svg>'
)}`

const names = ['吴', '李', '张', '王', '赵']
</script>
