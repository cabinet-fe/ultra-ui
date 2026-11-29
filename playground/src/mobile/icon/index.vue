<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 尺寸跟随 fontSize（默认 16px）</h3>
      <div class="row">
        <UIcon><Search /></UIcon>
        <UIcon><Bell /></UIcon>
        <UIcon><Setting /></UIcon>
        <UIcon><User /></UIcon>
        <UIcon><Star /></UIcon>
      </div>
    </section>

    <section>
      <h3>size · 数字按 px，或传带单位的字符串</h3>
      <div class="row" style="align-items: flex-end">
        <UIcon :size="12"><Search /></UIcon>
        <UIcon :size="20"><Search /></UIcon>
        <UIcon :size="32"><Search /></UIcon>
        <UIcon size="48px"><Search /></UIcon>
      </div>
      <p class="tip">size 传数字按 px 处理，也可以直接写 "48px" 字符串。</p>
    </section>

    <section>
      <h3>颜色 · 继承父级 color（svg 用 currentColor）</h3>
      <div class="row">
        <UIcon :size="24" style="color: var(--u-color-primary)"><Search /></UIcon>
        <UIcon :size="24" style="color: var(--u-color-success)"><Check /></UIcon>
        <UIcon :size="24" style="color: var(--u-color-warning)"><Bell /></UIcon>
        <UIcon :size="24" style="color: var(--u-color-danger)"><Delete /></UIcon>
      </div>
    </section>

    <section>
      <h3>旋转 · 类名 is-loading 挂在 UIcon 上</h3>
      <div class="row">
        <UIcon :size="24" :class="{ 'is-loading': spinning }"><Setting /></UIcon>
        <UButton size="small" @click="spinning = !spinning">切换动画</UButton>
      </div>
      <p class="tip">UIcon 无 loading prop，需自己挂 is-loading 类触发旋转。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { Bell, Check, Delete, Search, Setting, Star, User } from '@veltra/icons/normal'
import { UButton, UIcon } from '@veltra/mobile'
import { shallowRef } from 'vue'

const spinning = shallowRef(true)
</script>
