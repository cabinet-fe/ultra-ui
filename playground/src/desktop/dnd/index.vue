<template>
  <div class="demo">
    <section>
      <h3>单列表排序 · useDnD 接管 values，拖完自动写回数组</h3>
      <div ref="basicParent" :style="listStyle">
        <div v-for="item in basicValues" :key="item.id" :style="itemStyle">{{ item.label }}</div>
      </div>
      <p class="tip">当前顺序：{{ basicValues.map((item) => item.label).join(' → ') }}</p>
    </section>

    <section>
      <h3>跨列表转移 · 两个 useDnD 声明同一个 group 即可互拖</h3>
      <div class="row" style="align-items: flex-start">
        <div ref="todoParent" :style="listStyle">
          <div v-for="item in todoValues" :key="item.id" :style="itemStyle">{{ item.label }}</div>
        </div>
        <div ref="doneParent" :style="listStyle">
          <div v-for="item in doneValues" :key="item.id" :style="itemStyle">{{ item.label }}</div>
        </div>
      </div>
      <p class="tip">group 必须一致；容器留 min-height 才方便拖进空列表。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { animations, useDnD } from '@veltra/compositions'

interface DndItem {
  id: number
  label: string
}

const createItems = (prefix: string, count: number, startId = 1): DndItem[] =>
  Array.from({ length: count }, (_, i) => ({ id: startId + i, label: `${prefix} ${startId + i}` }))

// 容器需固定宽高才方便拖入；item 的 cursor 只作视觉提示
const listStyle =
  'display: flex; flex-direction: column; gap: 6px; width: 200px; min-height: 120px;' +
  ' padding: 8px; border: 1px dashed var(--u-border-color); border-radius: 4px'
const itemStyle =
  'padding: 6px 10px; border: 1px solid var(--u-border-color); border-radius: 4px; cursor: grab'

const { parentRef: basicParent, values: basicValues } = useDnD<DndItem>({
  values: createItems('事项', 4),
  plugins: [animations()]
})

const { parentRef: todoParent, values: todoValues } = useDnD<DndItem>({
  values: createItems('任务', 3),
  group: 'todo',
  plugins: [animations()]
})

const { parentRef: doneParent, values: doneValues } = useDnD<DndItem>({
  values: createItems('任务', 2, 4),
  group: 'todo',
  plugins: [animations()]
})
</script>
