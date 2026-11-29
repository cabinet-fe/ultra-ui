<template>
  <div class="demo">
    <section>
      <h3>基础用法 · items + activeKey，点击圆点 emit('jump', key)</h3>
      <div class="row" style="gap: 16px; align-items: flex-start">
        <div
          style="
            padding: 12px 8px;
            border: 1px solid var(--u-border-color);
            border-radius: var(--u-radius-default);
          "
        >
          <UAiSessionNav :items="items" :active-key="activeKey" @jump="activeKey = $event" />
        </div>
        <div class="stack" style="flex: 1; min-width: 0">
          <div
            v-for="item in items"
            :key="item.key"
            style="cursor: pointer"
            @click="activeKey = item.key"
          >
            <div :style="{ fontWeight: item.key === activeKey ? 600 : 400 }">
              {{ item.index + 1 }}. {{ item.question }}
            </div>
            <div class="hint">{{ item.answer }}</div>
          </div>
        </div>
      </div>
      <p class="tip">只画圆点，不负责定位；activeKey 由宿主按可视轮次维护，已读轮次自动淡化。</p>
    </section>

    <section>
      <h3>scrollable / min-items · 不满足 items.length ≥ minItems 时整体不渲染</h3>
      <div class="row">
        <UAiSessionNav :items="items" :active-key="activeKey" />
        <UAiSessionNav :items="items.slice(0, 2)" :min-items="3" />
        <UAiSessionNav :items="items" :scrollable="false" />
      </div>
      <p class="tip">
        三个实例依次为：正常显示、轮次不足 3（隐藏）、scrollable=false（隐藏）。minItems 默认 3。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { type AiSessionNavItem, UAiSessionNav } from '@veltra/ai'
import { ref } from 'vue'

const items: AiSessionNavItem[] = [
  { key: 't-1', index: 0, question: '如何按需导入组件？', answer: '直接 import，样式自动跟随。' },
  {
    key: 't-2',
    index: 1,
    question: '没有 AiChatDIKey 会报错吗？',
    answer: '不会，注入均带默认值。'
  },
  {
    key: 't-3',
    index: 2,
    question: '侧边面板全屏要注意什么？',
    answer: '父容器需 position: relative。'
  },
  { key: 't-4', index: 3, question: '圆点如何贴列表左侧？', answer: '外层容器绝对定位或弹性布局。' }
]

const activeKey = ref('t-3')
</script>
