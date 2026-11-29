<template>
  <div class="demo">
    <section>
      <h3>UTabs · 标签栏 + 内容面板，closable 让每个页签带关闭按钮</h3>
      <u-tabs v-model="active" closable :items="items" @close="closeTab">
        <template #basic>基础面板</template>
        <template #form>表单面板</template>
        <template #list>列表面板</template>
      </u-tabs>
      <p class="tip">面板插槽名必须等于 TabItem.key；close 只抛事件，需自行从 items 里删除该项。</p>
    </section>

    <section>
      <h3>UTabsHorizontal · 只有标签栏；block 让背景铺满父容器</h3>
      <u-tabs-horizontal v-model="barActive" closable block :items="barItems" @close="closeBar" />
      <span class="hint">当前激活：{{ barActive }}，关闭后需自行切到剩余页签。</span>
    </section>

    <section>
      <h3>UTabsVertical · 竖向标签栏，只有标签栏、不含内容面板</h3>
      <div class="row">
        <u-tabs-vertical v-model="vActive" :items="vItems" style="width: 160px" />
        <span style="flex: 1">当前激活：{{ vActive }}</span>
      </div>
      <p class="tip">
        position="left/right" 在独立标签栏上只作用于类名，真正左右排布要用组合版 u-tabs。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { TabItem } from '@veltra/desktop'
import { UTabs, UTabsHorizontal, UTabsVertical } from '@veltra/desktop'
import { shallowRef } from 'vue'

const items = shallowRef<TabItem[]>([
  { key: 'basic', name: '基础' },
  { key: 'form', name: '表单' },
  { key: 'list', name: '列表' }
])
const active = shallowRef('basic')

const barItems = shallowRef<TabItem[]>([
  { key: 'home', name: '首页' },
  { key: 'user', name: '用户管理' },
  { key: 'order', name: '订单中心' }
])
const barActive = shallowRef('home')

const vItems: TabItem[] = [
  { key: 'profile', name: '个人资料' },
  { key: 'security', name: '安全设置' },
  { key: 'notice', name: '通知偏好' }
]
const vActive = shallowRef('profile')

function closeTab(item: TabItem) {
  items.value = items.value.filter((i) => i.key !== item.key)
  if (active.value === item.key) active.value = items.value[0]?.key ?? ''
}

function closeBar(item: TabItem) {
  barItems.value = barItems.value.filter((i) => i.key !== item.key)
  if (barActive.value === item.key) barActive.value = barItems.value[0]?.key ?? ''
}
</script>
