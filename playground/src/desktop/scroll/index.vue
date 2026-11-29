<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 容器高度固定后内容超长才滚动</h3>
      <u-scroll height="160px" style="border: 1px solid var(--u-border-muted-color); padding: 8px">
        <p v-for="i of 30" :key="i" style="margin: 0 0 6px">第 {{ i }} 行内容</p>
      </u-scroll>
      <p class="tip">不传 height 时容器高度为 100%，父级没高度就不会出现滚动条。</p>
    </section>

    <section>
      <h3>always · 常显滚动条（默认悬浮才显示）</h3>
      <u-scroll
        height="120px"
        always
        style="border: 1px solid var(--u-border-muted-color); padding: 8px"
      >
        <p v-for="i of 20" :key="i" style="margin: 0 0 6px">第 {{ i }} 行内容</p>
      </u-scroll>
    </section>

    <section>
      <h3>scrollTo · 通过 ref 编程式滚动</h3>
      <div class="row" style="margin-bottom: 8px">
        <u-button size="small" @click="scrollRef?.scrollTo({ y: 0 })">回到顶部</u-button>
        <u-button size="small" @click="scrollRef?.scrollTo({ x: 0 })">回到最左</u-button>
      </div>
      <u-scroll
        ref="scrollRef"
        height="120px"
        style="border: 1px solid var(--u-border-muted-color); padding: 8px"
      >
        <p v-for="i of 20" :key="i" style="margin: 0; width: 1200px">
          第 {{ i }} 行：横向超长内容用于演示横向滚动
        </p>
      </u-scroll>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { ScrollExposed } from '@veltra/desktop'
import { UButton, UScroll } from '@veltra/desktop'
import { shallowRef } from 'vue'

const scrollRef = shallowRef<ScrollExposed>()
</script>
