<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 默认折叠，展开后限高 220px 并吸附最新一行</h3>
      <UAiReasoning :content="reasoning" :duration-ms="4200" />
    </section>

    <section>
      <h3>default-expanded · 默认展开与持久化耗时</h3>
      <UAiReasoning :content="reasoning" :duration-ms="4200" default-expanded />
      <p class="tip">
        折叠会卸载正文
        DOM；耗时由数据层（ChatReasoningPart.durationMs）持久化后直接传入，重新挂载零闪烁。
      </p>
    </section>

    <section>
      <h3>thinking · 思考中（标题扫光，折叠态在头部滚动最新一行）</h3>
      <UAiReasoning :content="streamingContent" thinking />
      <p class="tip">
        thinking 置回 false 即落定，标题按 duration-ms 展示耗时；流式增量由外部持续改写 content。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UAiReasoning } from '@veltra/ai'

const reasoning = [
  '1. 确认组件是否依赖 UAiChat 注入：inject(AiChatDIKey, undefined) 安全回落。',
  '2. 读取 props：content / thinking / durationMs / defaultExpanded。',
  '3. 给出最小可运行示例。'
].join('\n')

const streamingContent = '正在核对 types/ai-reasoning.ts 的字段与默认值…'
</script>
