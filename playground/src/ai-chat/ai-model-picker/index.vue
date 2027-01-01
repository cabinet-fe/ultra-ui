<template>
  <div class="demo">
    <section>
      <h3>一体化模型与推理滑块 · 段数随所选模型推理等级自动变化（含关闭档）</h3>
      <div class="row">
        <UAiModelPicker v-model="model" v-model:reasoning-level="level" :models="models" />
        <span class="hint"
          >模型：{{ model ?? '未选择' }} · 推理：{{ level === '' ? '关闭' : (level ?? '无') }}</span
        >
      </div>
      <p class="tip">
        点开面板可拖动胶囊滑块调节推理强度，点击模型名右侧箭头切换模型；无推理等级的模型直接展示模型列表。
      </p>
    </section>

    <section>
      <h3>placeholder / disabled · 未选中与锁定态</h3>
      <div class="row">
        <UAiModelPicker v-model="empty" :models="models" placeholder="请选择模型" />
        <UAiModelPicker v-model="model" v-model:reasoning-level="level" :models="models" disabled />
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { type ChatModel, UAiModelPicker } from '@veltra/ai'
import { ref } from 'vue'

const models: ChatModel[] = [
  {
    id: 'gemini-helium',
    label: 'Gemini Helium',
    description: '4 档推理（含关闭推理）',
    reasoningLevels: [
      { value: '', label: 'Off' },
      { value: 'low', label: 'Low' },
      { value: 'high', label: 'High' },
      { value: 'extra', label: 'Extra' }
    ],
    defaultReasoningLevel: 'extra'
  },
  {
    id: 'pro',
    label: 'Veltra Pro',
    description: '2 档推理切换',
    reasoningLevels: [
      { value: 'low', label: '快速' },
      { value: 'high', label: '深度' }
    ],
    defaultReasoningLevel: 'high'
  },
  { id: 'lite', label: 'Veltra Lite', description: '极速低延迟（无推理档位）' }
]

const model = ref<string | undefined>('gemini-helium')
const empty = ref<string | undefined>(undefined)
const level = ref<string | undefined>('extra')
</script>
