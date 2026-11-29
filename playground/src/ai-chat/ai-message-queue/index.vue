<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 队列只负责展示与发事件，增删由宿主改数组</h3>
      <UAiMessageQueue :queue="queue" @start-now="drop" @remove="drop" />
      <p class="tip">start-now / edit / remove 都只回传 id，从 queue 里删掉才会消失。</p>
    </section>

    <section>
      <h3>编辑流 · edit 取回内容到输入框，改完再按需插回队列</h3>
      <div class="row">
        <UInput v-model="draft" placeholder="取回的消息会落到这里" style="flex: 1" />
        <UButton size="small" type="primary" :disabled="!draft" @click="enqueue">入队</UButton>
      </div>
      <UAiMessageQueue :queue="editing" @edit="recall" @remove="dropEditing" />
    </section>

    <section>
      <h3>readonly · 只读态隐藏立即开始 / 编辑 / 移除</h3>
      <UAiMessageQueue :queue="staticQueue" readonly />
      <p class="tip">queue 为空数组时组件不渲染任何 DOM。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { type ChatQueuedMessage, UAiMessageQueue } from '@veltra/ai'
import { UButton, UInput } from '@veltra/desktop'
import { ref } from 'vue'

const seed = (): ChatQueuedMessage[] => [
  { id: 'q-1', content: '补充说明侧边面板的全屏容器要求' },
  { id: 'q-2', content: '生成一份组件迁移 checklist' }
]

const queue = ref<ChatQueuedMessage[]>(seed())
const editing = ref<ChatQueuedMessage[]>(seed())
const staticQueue: ChatQueuedMessage[] = [
  { id: 'rq-1', content: '仅作待执行排队状态展示' },
  { id: 'rq-2', content: '只读模式没有操作按钮' }
]
const draft = ref('')
let seq = 3

const drop = (id: string) => (queue.value = queue.value.filter((item) => item.id !== id))
const dropEditing = (id: string) => (editing.value = editing.value.filter((item) => item.id !== id))

const recall = (id: string) => {
  draft.value = editing.value.find((item) => item.id === id)?.content ?? ''
  dropEditing(id)
}

const enqueue = () => {
  editing.value = [...editing.value, { id: `q-${seq++}`, content: draft.value }]
  draft.value = ''
}
</script>
