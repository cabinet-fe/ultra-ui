<template>
  <div class="demo">
    <section>
      <h3>基础用法 · message / message.success / warn / error 直接函数调用</h3>
      <div class="row">
        <u-button @click="message('普通消息')">默认</u-button>
        <u-button type="success" @click="message.success('保存成功')">success</u-button>
        <u-button type="warning" @click="message.warn('磁盘空间不足')">warn</u-button>
        <u-button type="danger" @click="message.error('请求失败')">error</u-button>
        <u-button type="info" @click="message.info('已复制到剪贴板')">info</u-button>
      </div>
      <p class="tip">默认 3s 自动关闭；返回实例，可直接 .close()。</p>
    </section>

    <section>
      <h3>closable / duration · 手动关闭与常驻</h3>
      <div class="row">
        <u-button @click="message({ message: '点右侧 × 关闭', closable: true })">
          可手动关闭
        </u-button>
        <u-button @click="message({ message: '不会自动消失', duration: 0, closable: true })">
          duration: 0 常驻
        </u-button>
        <u-button @click="message.closeAll()">closeAll</u-button>
      </div>
    </section>

    <section>
      <h3>onClosed · 关闭动画结束后回调（也可用实例的 onClosed Promise）</h3>
      <div class="row">
        <u-button @click="msg">onClosed 回调</u-button>
        <span class="hint">已关闭 {{ closed }} 条</span>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, message } from '@veltra/desktop'
import { shallowRef } from 'vue'

const closed = shallowRef(0)

function msg() {
  message({ message: '关闭后回调计数', type: 'success', onClosed: () => closed.value++ })
}
</script>
