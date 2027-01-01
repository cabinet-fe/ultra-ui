<template>
  <div class="demo">
    <section>
      <h3>基础用法 · v-model 绑定等级 value，支持关闭推理档位</h3>
      <div class="row">
        <UAiReasoningPicker v-model="level" :levels="levels" />
        <span class="hint">当前：{{ level === '' ? '关闭' : (level ?? '未选择') }}</span>
      </div>
    </section>

    <section>
      <h3>levels.length === 1 · 单档位不渲染任何 DOM</h3>
      <div class="row">
        <UAiReasoningPicker v-model="level" :levels="[{ value: 'default', label: '默认' }]" />
        <span class="hint">左侧留空即组件未渲染，宿主无需自己判断档位数量。</span>
      </div>
    </section>

    <section>
      <h3>placeholder / disabled · 未选中回落到占位文案</h3>
      <div class="row">
        <UAiReasoningPicker v-model="unset" :levels="levels" placeholder="选择思考深度" />
        <UAiReasoningPicker v-model="level" :levels="levels" disabled />
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { type ChatReasoningLevel, UAiReasoningPicker } from '@veltra/ai'
import { ref } from 'vue'

const levels: ChatReasoningLevel[] = [
  { value: '', label: '关闭' },
  { value: 'low', label: '快速' },
  { value: 'medium', label: '均衡' },
  { value: 'high', label: '深度' },
  { value: 'max', label: '极致' }
]

const level = ref<string | undefined>('high')
const unset = ref<string | undefined>(undefined)
</script>
