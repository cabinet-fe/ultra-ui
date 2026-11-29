<template>
  <div class="demo">
    <section>
      <h3>type · 四种语义色（不传为 info）</h3>
      <div class="stack">
        <u-alert v-for="item of alerts" :key="item.type" v-bind="item" show-icon />
      </div>
    </section>

    <section>
      <h3>title / description · 描述可省略，也可用默认插槽</h3>
      <div class="stack">
        <u-alert title="仅标题" type="info" show-icon />
        <u-alert type="success" title="标题来自 title prop" show-icon>
          描述可以走默认插槽，能放任意节点。
        </u-alert>
      </div>
    </section>

    <section>
      <h3>closable · 组件只隐藏自身，数据由 close 事件移除</h3>
      <div class="stack">
        <u-alert
          v-for="(item, i) of closable"
          :key="item.type"
          :type="item.type"
          :title="item.title"
          closable
          @close="closable.splice(i, 1)"
        />
      </div>
      <p class="tip">
        组件关闭后只是隐藏自身，数据不会自动删——需在 close 里自己移除（示例已 splice）。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { AlertProps } from '@veltra/desktop'
import { UAlert } from '@veltra/desktop'
import { ref } from 'vue'

const alerts: AlertProps[] = [
  { type: 'info', title: '信息提示', description: '行内提示条常驻页面，不会自动消失。' },
  { type: 'success', title: '操作成功', description: '数据已保存。' },
  { type: 'warning', title: '注意警告', description: '该操作会影响线上数据。' },
  { type: 'error', title: '错误提示', description: '请求失败，请稍后重试。' }
]

const closable = ref<AlertProps[]>([
  { type: 'info', title: '点击右侧图标关闭' },
  { type: 'warning', title: '关闭后从列表移除' }
])
</script>
