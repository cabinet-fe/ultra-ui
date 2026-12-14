<template>
  <div v-bind="$attrs" :class="[cls.b, bem.is('disabled', disabled)]">
    <u-scroll :class="cls.e('board')" :content-class="cls.e('columns')">
      <KanbanColumn v-for="column of localColumns" :key="column.key" :column="column">
        <template #header="{ column: col, count }">
          <slot name="header" :column="col" :count="count" />
        </template>
        <template #card="{ card, column: col, index }">
          <slot name="card" :card="card" :column="col" :index="index" />
        </template>
        <template #empty="{ column: col }">
          <slot name="empty" :column="col" />
        </template>
      </KanbanColumn>
    </u-scroll>
  </div>
</template>

<script lang="ts" setup>
import './style'
import { bem } from '@veltra/utils'
import { onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'

import type { KanbanColumnItem, KanbanEmits, KanbanProps, KanbanSlots } from '../../types'
import { UScroll } from '../scroll'
import { currentKanbanDrag, KanbanDIKey, onKanbanDragEnded, type KanbanContext } from './di'
import KanbanColumn from './kanban-column.vue'

defineOptions({ name: 'UKanban', inheritAttrs: false })

const props = withDefaults(defineProps<KanbanProps>(), {
  cardKey: 'id',
  titleKey: 'title',
  disabled: false,
  countable: true,
  placeholder: '暂无内容'
})

const emit = defineEmits<KanbanEmits>()
defineSlots<KanbanSlots>()

const cls = bem('kanban')

// 拖拽写回的本地数据源：props 拷贝一份避免原地改父级数据，
// 拖拽结果经 update:columns 交给父级决定是否受控回写
const localColumns = ref<KanbanColumnItem[]>([])

watch(
  () => props.columns,
  (columns) => {
    localColumns.value = (columns ?? []).map((column) => ({ ...column, items: [...column.items] }))
    syncDraggedCards()
  },
  { immediate: true }
)

// 拖拽期间消费者在 update:columns 里重算字段（sortOrder / updatedAt）会整批换新对象，
// 拖拽库仍持有旧对象；它的深比较找不到旧项，每次排序都会再插入一份。这里按 cardKey
// 把拖拽态持有的卡片值重绑到本地最新对象上。
function syncDraggedCards() {
  const drag = currentKanbanDrag()
  if (!drag) return
  const key = props.cardKey

  function findLatest(value: unknown) {
    if (typeof value !== 'object' || value === null) return value
    const id = (value as Record<string, any>)[key]
    if (id === undefined) return value
    for (const column of localColumns.value) {
      for (const card of column.items) {
        if (card[key] === id) return card
      }
    }
    return value
  }

  const dragged = findLatest(drag.draggedNode.data.value)
  drag.draggedNode.data.value = dragged
  for (const node of drag.draggedNodes) {
    node.data.value = node.data === drag.draggedNode.data ? dragged : findLatest(node.data.value)
  }
  if (drag.currentTargetValue !== undefined) {
    drag.currentTargetValue = findLatest(drag.currentTargetValue)
  }
}

function snapshot(): KanbanColumnItem[] {
  return localColumns.value.map((column) => ({ ...column, items: [...column.items] }))
}

function reorderColumn(columnKey: string, items: Record<string, any>[]) {
  localColumns.value = localColumns.value.map((column) =>
    column.key === columnKey ? { ...column, items } : column
  )
  emit('update:columns', snapshot())
}

// 列的 onSort / onTransfer 在 dragover 阶段就触发（早于松手）：此时通知消费者落库并回填 columns，
// 松手后拖拽库仍会把旧对象写进目标列，同一 cardKey 渲染两份。change 的契约是
// 「一次拖拽结束后触发一次」，因此这两个回调只标记「本看板数据已变」，emit 统一等到结束。
// 结束信号订阅拖拽库的全局 dragEnded：各列自己的 onDragend 只在拖拽起点所在的看板上触发，
// 跨看板拖入时目标看板收不到，会漏掉它那一半的变更。
let changePending = false
let unsubscribeDragEnded: (() => void) | undefined

function flushChange() {
  if (!changePending) return
  changePending = false
  emit('change', snapshot())
}

function notifyChange() {
  changePending = true
}

onMounted(() => {
  unsubscribeDragEnded = onKanbanDragEnded(flushChange)
})

onBeforeUnmount(() => unsubscribeDragEnded?.())

provide(KanbanDIKey, {
  kanbanProps: props,
  cls,
  reorderColumn,
  notifyChange
} satisfies KanbanContext)
</script>
