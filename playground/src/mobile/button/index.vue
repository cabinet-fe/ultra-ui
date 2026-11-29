<template>
  <div class="demo">
    <section>
      <h3>type · 语义色（不传 type 为默认灰底）</h3>
      <div class="row">
        <UButton>默认</UButton>
        <UButton type="primary">主要</UButton>
        <UButton type="success">成功</UButton>
        <UButton type="warning">警告</UButton>
        <UButton type="danger">危险</UButton>
        <UButton type="info">信息</UButton>
      </div>
    </section>

    <section>
      <h3>size / plain / text · 尺寸与形态</h3>
      <div class="row">
        <UButton type="primary" size="small">小</UButton>
        <UButton type="primary">中</UButton>
        <UButton type="primary" size="large">大</UButton>
        <UButton type="primary" plain>朴素</UButton>
        <UButton type="primary" text>文本</UButton>
      </div>
    </section>

    <section>
      <h3>icon / circle · 图标按钮需自带 aria-label</h3>
      <div class="row">
        <UButton type="primary" :icon="Edit">编辑</UButton>
        <UButton type="primary" :icon="ArrowRight" icon-position="right">下一步</UButton>
        <UButton type="primary" circle :icon="Search" aria-label="搜索" />
      </div>
      <p class="tip">组件不注入默认可访问名，仅图标按钮必须显式传 aria-label。</p>
    </section>

    <section>
      <h3>loading / disabled · 均不派发 click</h3>
      <div class="row">
        <UButton type="primary" :loading="saving" @click="save">保存</UButton>
        <UButton type="primary" loading :loading-icon="Refresh">自定义加载图标</UButton>
        <UButton type="warning" disabled>禁用</UButton>
      </div>
      <p class="tip">点击「保存」进入 1.2s 加载态，期间 click 被组件吞掉。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { ArrowRight, Edit, Refresh, Search } from '@veltra/icons/normal'
import { UButton } from '@veltra/mobile'
import { shallowRef } from 'vue'

const saving = shallowRef(false)

function save() {
  saving.value = true
  setTimeout(() => (saving.value = false), 1200)
}
</script>
