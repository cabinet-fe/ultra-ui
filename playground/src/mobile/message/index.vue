<template>
  <div class="demo">
    <section>
      <h3>基础用法 · message 为函数式调用，默认 3s 自动关闭</h3>
      <div class="row">
        <UButton type="primary" @click="message('已保存')">默认提示</UButton>
        <UButton @click="message.closeAll()">关闭全部</UButton>
      </div>
    </section>

    <section>
      <h3>类型快捷方法 · success / warn / info / error</h3>
      <div class="row">
        <UButton
          v-for="type of types"
          :key="type"
          size="small"
          @click="message[type](labels[type])"
        >
          {{ type }}
        </UButton>
      </div>
    </section>

    <section>
      <h3>常用配置 · duration / closable，或拿实例手动关闭</h3>
      <div class="row">
        <UButton
          size="small"
          @click="message({ message: '常驻提示', duration: 0, closable: true })"
        >
          duration 0
        </UButton>
        <UButton size="small" @click="sticky">手动 close()</UButton>
      </div>
      <p class="tip">
        duration: 0 常驻并自动带关闭按钮；也可保存实例手动 close()，onClosed 在退场动画结束后触发。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { MessageType } from '@veltra/mobile'
import { message, UButton } from '@veltra/mobile'

const types: MessageType[] = ['success', 'warn', 'info', 'error']
const labels: Record<string, string> = {
  success: '保存成功',
  warn: '库存不足',
  info: '已同步',
  error: '网络异常'
}

function sticky() {
  const instance = message({ message: '2s 后手动关闭', duration: 0 })
  setTimeout(() => instance.close(), 2000)
}
</script>
