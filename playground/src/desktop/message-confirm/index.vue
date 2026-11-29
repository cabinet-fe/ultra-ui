<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 返回实例，onClosed Promise 解析用户操作</h3>
      <div class="row">
        <u-button type="primary" @click="confirm">打开确认框</u-button>
        <span class="hint">上次结果：{{ result || '—' }}</span>
      </div>
      <p class="tip">onClosed 在关闭动画结束后 resolve，值为 'confirm' | 'cancel'。</p>
    </section>

    <section>
      <h3>语义快捷方法 · messageConfirm.danger / warning 预设确认按钮类型</h3>
      <div class="row">
        <u-button type="danger" @click="remove">删除文件</u-button>
        <u-button @click="warning">警告确认</u-button>
      </div>
      <p class="tip">快捷方法第一个参数只传 message，配置项仍可照常传。</p>
    </section>

    <section>
      <h3>自定义按钮文案 + onClose 同步回调</h3>
      <u-button @click="submit">提交审核</u-button>
      <p class="tip">cancelButtonText 传空字符串即不显示取消按钮；onClose 在点击时同步触发。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, messageConfirm } from '@veltra/desktop'
import type { MessageConfirmAction } from '@veltra/desktop'
import { shallowRef } from 'vue'

const result = shallowRef<MessageConfirmAction | ''>('')

function confirm() {
  messageConfirm({
    title: '确认操作',
    message: '此操作执行后无法撤销，确定继续吗？'
  }).onClosed.then((action) => (result.value = action))
}

function remove() {
  messageConfirm
    .danger('确认删除该文件吗？此操作不可撤销')
    .onClosed.then((action) => (result.value = action))
}

function warning() {
  messageConfirm.warning('余额不足，是否继续？').onClosed.then((action) => (result.value = action))
}

function submit() {
  messageConfirm({
    title: '提交审核',
    message: '提交后将不能再修改，确认提交吗？',
    confirmButtonText: '提交',
    cancelButtonText: '再想想',
    onClose: (action) => (result.value = action)
  })
}
</script>
