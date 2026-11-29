<template>
  <div class="demo">
    <section>
      <h3>容器内回顶 · target 指定滚动容器，超过 visibility-height 才出现</h3>
      <div
        ref="box"
        style="height: 200px; overflow-y: auto; border: 1px dashed var(--u-border-color)"
      >
        <p v-for="n of 30" :key="n" style="margin: 8px">第 {{ n }} 行（向下滚动看右下角）</p>
      </div>
      <u-back-top :target="box" :visibility-height="100" @click="clicks++" />
      <p class="tip">
        默认监听 window；监听滚动容器内部必须传 target（元素或 CSS 选择器）。已点 {{ clicks }} 次。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UBackTop } from '@veltra/desktop'
import { shallowRef, useTemplateRef } from 'vue'

const box = useTemplateRef<HTMLElement>('box')
const clicks = shallowRef(0)
</script>
