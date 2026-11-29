<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑定模型 id，面板副标题取 description</h3>
      <div class="row">
        <UAiModelPicker v-model="model" :models="models" />
        <span class="hint">当前：{{ model ?? '未选择' }}</span>
      </div>
    </section>

    <section>
      <h3>placeholder / disabled · 未选中与锁定态</h3>
      <div class="row">
        <UAiModelPicker v-model="empty" :models="models" placeholder="请选择模型" />
        <UAiModelPicker v-model="model" :models="models" disabled />
      </div>
    </section>

    <section>
      <h3>change · 只回传 (id, model)，推理等级要宿主自己校正</h3>
      <div class="row">
        <UAiModelPicker v-model="model" :models="models" @change="onChange" />
        <UAiReasoningPicker v-model="level" :levels="levelsOf(model)" />
      </div>
      <p class="tip">切到无 reasoningLevels 的模型时推理选择器直接不渲染，level 需清空。</p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import {
  type ChatModel,
  type ChatReasoningLevel,
  UAiModelPicker,
  UAiReasoningPicker
} from '@veltra/ai'
import { ref } from 'vue'

const models: ChatModel[] = [
  {
    id: 'pro',
    label: 'Veltra Pro',
    description: '多步深度推理',
    reasoningLevels: [
      { value: 'low', label: '快速' },
      { value: 'high', label: '深度' }
    ],
    defaultReasoningLevel: 'high'
  },
  { id: 'lite', label: 'Veltra Lite', description: '极速低延迟' }
]

const model = ref<string | undefined>('pro')
const empty = ref<string | undefined>(undefined)
const level = ref<string | undefined>('high')

const levelsOf = (id?: string): ChatReasoningLevel[] =>
  models.find((m) => m.id === id)?.reasoningLevels ?? []

const onChange = (id: string) =>
  (level.value = models.find((m) => m.id === id)?.defaultReasoningLevel)
</script>
