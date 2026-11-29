<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 传对象，onClosed 回调拿到 confirm / cancel</h3>
      <UButton type="primary" @click="remove">删除记录</UButton>
      <p class="tip">最近操作：{{ lastAction || '-' }}</p>
    </section>

    <section>
      <h3>快捷方法 · danger / warning / success，语义色落在确认按钮</h3>
      <div class="row">
        <UButton type="danger" size="small" @click="askDanger">danger</UButton>
        <UButton size="small" @click="askWarning">warning</UButton>
        <UButton size="small" @click="askSuccess">success</UButton>
      </div>
    </section>

    <section>
      <h3>onClosed 是 Promise · await 用户选择再继续业务</h3>
      <UButton size="small" @click="confirmThenSubmit">确认后提交</UButton>
      <p class="tip">
        返回值是 'confirm' | 'cancel'；也可用 onClosed 回调。不传 cancelButtonText 即只有确认按钮。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { messageConfirm, UButton } from '@veltra/mobile'
import { shallowRef } from 'vue'

const lastAction = shallowRef('')

function remove() {
  messageConfirm({
    title: '删除确认',
    message: '删除后无法恢复，确定继续吗？',
    cancelButtonText: '取消',
    onClosed: (action) => (lastAction.value = action)
  })
}

async function confirmThenSubmit() {
  const action = await messageConfirm({
    title: '提交',
    message: '提交后进入审核流程。',
    cancelButtonText: '取消'
  }).onClosed
  lastAction.value = action === 'confirm' ? '已提交' : '已取消'
}

function askDanger() {
  messageConfirm.danger('确认删除该文件吗？', { cancelButtonText: '取消' })
}

function askWarning() {
  messageConfirm.warning('网络不稳定，建议稍后重试', { cancelButtonText: '暂不' })
}

function askSuccess() {
  messageConfirm.success('同步完成，是否查看结果？', { cancelButtonText: '以后再看' })
}
</script>
