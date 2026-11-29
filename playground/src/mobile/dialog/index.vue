<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 控制显隐，点击确认 / 取消自动关闭</h3>
      <UButton type="primary" @click="basic = true">打开对话框</UButton>
      <UDialog v-model="basic" title="通知" @confirm="confirmed++">
        <p>移动端对话框为居中卡片：标题与正文居中，按钮组等宽铺满、主操作居右。</p>
      </UDialog>
      <p class="tip">confirm 触发 {{ confirmed }} 次；打开期间背景滚动被锁定，完全关闭后恢复。</p>
    </section>

    <section>
      <h3>show-cancel=false · 仅保留确认按钮</h3>
      <UButton @click="onlyConfirm = true">打开公告</UButton>
      <UDialog v-model="onlyConfirm" title="公告" confirm-text="知道了" :show-cancel="false">
        <p>单操作提示用 show-cancel 关掉取消按钮。</p>
      </UDialog>
    </section>

    <section>
      <h3>footer 插槽 · 整个按钮组由插槽接管（插槽作用域有 close）</h3>
      <UButton @click="custom = true">自定义按钮组</UButton>
      <UDialog v-model="custom" title="请选择">
        <template #footer="{ close }">
          <UButton text @click="close">再想想</UButton>
          <UButton type="danger" @click="close">删除</UButton>
        </template>
        <p>footer 插槽里拿到的 close 可直接关闭对话框。</p>
      </UDialog>
    </section>

    <section>
      <h3>fullscreen · 铺满视口，内容超高时在卡片内滚动</h3>
      <UButton @click="full = true">全屏对话框</UButton>
      <UDialog v-model="full" title="全屏" fullscreen>
        <p v-for="i in 20" :key="i">第 {{ i }} 行内容</p>
      </UDialog>
      <p class="tip">
        非模态用 :modal="false"（无遮罩、点空白不关闭）；正文左对齐用 content-align="left"。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, UDialog } from '@veltra/mobile'
import { shallowRef } from 'vue'

const basic = shallowRef(false)
const onlyConfirm = shallowRef(false)
const custom = shallowRef(false)
const full = shallowRef(false)
const confirmed = shallowRef(0)
</script>
