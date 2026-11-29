<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑激活项 key，面板内容用同名插槽</h3>
      <UTabs v-model="active" :items="items">
        <template #a>面板 A</template>
        <template #c>面板 C</template>
      </UTabs>
      <p class="tip">disabled 标签压暗且点击不切换；v-model 指到 disabled 项时其面板仍会渲染。</p>
    </section>

    <section>
      <h3>rounded + block · 胶囊风格并铺满父容器宽度</h3>
      <UTabs v-model="rounded" :items="items" rounded block>
        <template #a>面板 A</template>
        <template #c>面板 C</template>
      </UTabs>
    </section>

    <section>
      <h3>closable · 标签可关闭，@close 里自行维护 items 与激活项</h3>
      <UTabs v-model="closeActive" :items="closableItems" closable @close="onClose">
        <template v-for="item of closableItems" :key="item.key" #[item.key]>
          {{ item.name }} 的内容
        </template>
      </UTabs>
      <p class="tip">组件不删除数据，需在 @close 里过滤 items 并把 v-model 切到剩余项。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { TabItem } from '@veltra/mobile'
import { UTabs } from '@veltra/mobile'
import { shallowRef } from 'vue'

const items: TabItem[] = [
  { key: 'a', name: '标签 A' },
  { key: 'b', name: '标签 B', disabled: true },
  { key: 'c', name: '标签 C' }
]

const active = shallowRef('a')
const rounded = shallowRef('a')

const closableItems = shallowRef<TabItem[]>(
  Array.from({ length: 5 }, (_, i) => ({ key: `t${i + 1}`, name: `标签 ${i + 1}` }))
)
const closeActive = shallowRef('t1')

function onClose(item: TabItem) {
  closableItems.value = closableItems.value.filter((i) => i.key !== item.key)
  if (closeActive.value === item.key) closeActive.value = closableItems.value[0]?.key ?? ''
}
</script>
