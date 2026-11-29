<template>
  <div class="demo">
    <section>
      <h3>items · 悬停展开，点击项回传 key</h3>
      <u-float-button :items="items" @click="last = $event" />
      <p class="tip">按钮 Teleport 到 body，固定在右下角；有 icon 显示图标，否则取 name 首字。</p>
      <p class="tip">已点击：{{ last }}</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { FloatButtonItem } from '@veltra/desktop'
import { UFloatButton } from '@veltra/desktop'
import { Star } from '@veltra/icons/normal'
import { shallowRef } from 'vue'

const items: FloatButtonItem[] = [
  { key: 'star', name: '收藏', icon: Star },
  { key: 'help', name: '帮助' },
  { key: 'top', name: '顶部', type: 'danger' }
]

const last = shallowRef('无')
</script>
