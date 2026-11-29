<template>
  <div class="demo">
    <section>
      <h3>基础 · dots / arrows，v-model:active-index 从头 0 开始</h3>
      <u-carousel v-model:active-index="active" arrows style="max-width: 560px">
        <u-carousel-item v-for="(color, i) of colors" :key="i">
          <div :style="{ ...pageStyle, background: color }">第 {{ i + 1 }} 页</div>
        </u-carousel-item>
      </u-carousel>
      <p class="tip">当前第 {{ active + 1 }} 页；arrows 与 dots 都可省略，仅保留一种切换方式。</p>
    </section>

    <section>
      <h3>autoplay · interval 毫秒，鼠标悬停时暂停</h3>
      <u-carousel autoplay :interval="2000" arrows style="max-width: 560px">
        <u-carousel-item v-for="(color, i) of colors" :key="i">
          <div :style="{ ...pageStyle, background: color }">{{ i + 1 }}</div>
        </u-carousel-item>
      </u-carousel>
    </section>

    <section>
      <h3>loop=false · 首末页箭头禁用，不循环</h3>
      <u-carousel :loop="false" :dots="false" arrows style="max-width: 560px">
        <u-carousel-item v-for="(color, i) of colors.slice(0, 3)" :key="i">
          <div :style="{ ...pageStyle, background: color }">{{ i + 1 }}</div>
        </u-carousel-item>
      </u-carousel>
      <p class="tip">loop 默认 true；dots=false 可隐藏指示器。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UCarousel, UCarouselItem } from '@veltra/desktop'
import { shallowRef } from 'vue'

const colors = ['#2b587c', '#4d7ea8', '#7aa5c2', '#a8c4d8']
const active = shallowRef(0)

const pageStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: '180px',
  fontSize: '22px',
  color: '#fff'
}
</script>
