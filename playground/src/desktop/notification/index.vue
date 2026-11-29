<template>
  <div class="demo">
    <section>
      <h3>基础用法 · notification({ title, message, type }) 从右下角弹出</h3>
      <div class="row">
        <u-button type="primary" @click="show">打开通知</u-button>
        <u-button @click="showWithType">带 type</u-button>
      </div>
      <p class="tip">默认 4.5s 自动关闭，duration 传 0 则常驻；返回实例可 .close()。</p>
    </section>

    <section>
      <h3>语义快捷方法 · notification.success / warning / danger…</h3>
      <div class="row">
        <u-button type="success" @click="notification.success('保存成功')">success</u-button>
        <u-button type="warning" @click="notification.warning('额度即将用尽')">warning</u-button>
        <u-button type="danger" @click="notification.danger('同步失败')">danger</u-button>
      </div>
    </section>

    <section>
      <h3>position / buttonText / closable · 换角落、带操作按钮、常驻</h3>
      <div class="row">
        <u-button @click="showAction">右上角 + 操作按钮</u-button>
        <u-button @click="notification.closeAll()">closeAll</u-button>
      </div>
      <p class="tip">closeAll() 清空全部；传 position 只清空该角落的栈。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UButton, notification } from '@veltra/desktop'

let count = 0

function show() {
  count++
  notification({ title: `事件 ${count}`, message: '周日 9:00 的日程已创建成功。' })
}

function showWithType() {
  notification({ title: '部署完成', message: 'v2.4.0 已上线生产环境', type: 'success' })
}

function showAction() {
  notification({
    title: '有新版本',
    message: '建议在空闲时段升级',
    position: 'top-right',
    buttonText: '查看',
    duration: 0,
    closable: true,
    onClick: () => notification.closeAll()
  })
}
</script>
