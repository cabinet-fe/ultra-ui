<template>
  <div class="demo">
    <section>
      <h3>基础看板 · 列内排序 + 跨列拖拽（拖卡片左侧手柄）</h3>
      <u-kanban v-model:columns="columns" style="height: 300px" @change="onSync" />
      <p class="tip">{{ snapshot }}</p>
    </section>

    <section>
      <h3>card-key / title-key · 自定义卡片字段名</h3>
      <u-kanban
        v-model:columns="custom"
        card-key="no"
        title-key="name"
        placeholder="拖到这里"
        style="height: 260px"
      />
      <p class="tip">默认取 id / title；字段名与数据不符时卡片没有 key，标题与拖拽排序都会异常。</p>
    </section>

    <section>
      <h3>有坑 · 只传 :columns（单向）时父级数据不会更新</h3>
      <u-kanban :columns="readonlyData" style="height: 260px" />
      <p class="tip">
        组件内部维护副本，拖拽画面照常变化，但 update:columns 没人接；父级再传新数据就回弹。用
        v-model:columns 接住。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import type { KanbanColumnItem } from '@veltra/desktop'
import { UKanban } from '@veltra/desktop'
import { ref, shallowRef } from 'vue'

const columns = ref<KanbanColumnItem[]>([
  {
    key: 'todo',
    title: '待办',
    items: [
      { id: 1, title: '梳理需求' },
      { id: 2, title: '补单测' }
    ]
  },
  { key: 'done', title: '已完成', items: [{ id: 3, title: '技术调研' }] }
])

const custom = ref<KanbanColumnItem[]>([
  { key: 'bugs', name: '缺陷', items: [{ no: 'b-1', name: '样式错位' }] },
  { key: 'ideas', name: '想法', items: [{ no: 'i-1', name: '支持多选拖拽' }] }
])

const readonlyData: KanbanColumnItem[] = [
  { key: 'a', title: 'A 列', items: [{ id: 1, title: '拖我试试' }] },
  { key: 'b', title: 'B 列', items: [] }
]

const snapshot = shallowRef('拖拽结束后 change 回传最新列数据')

function onSync(list: KanbanColumnItem[]) {
  snapshot.value = list
    .map((c) => `${c.title}：${c.items.map((i) => i.title).join('、')}`)
    .join(' / ')
}
</script>
