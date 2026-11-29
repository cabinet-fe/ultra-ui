<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 默认折叠，展开后限高 220px 并吸附最新一行</h3>
      <UAiReasoning :content="reasoning" :duration="4200" />
    </section>

    <section>
      <h3>default-expanded / cache-key · 展开态与耗时记忆</h3>
      <UAiReasoning :content="reasoning" cache-key="demo-reasoning" default-expanded />
      <p class="tip">
        折叠会卸载正文 DOM；传 cache-key 后重新挂载仍可还原「思考了 4s」。不传 duration 时按
        thinking 的起止时间自测耗时。
      </p>
    </section>

    <section>
      <h3>thinking · 思考中（标题扫光，折叠态在头部滚动最新一行）</h3>
      <UAiReasoning :content="streamingContent" thinking cache-key="demo-thinking" />
      <p class="tip">
        thinking 置回 false 即落定，标题改为耗时；流式增量同样由外部持续改写 content。
      </p>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { UAiReasoning } from '@veltra/ai'

const reasoning = [
  '1. 确认组件是否依赖 UAiChat 注入：inject(AiChatDIKey, undefined) 安全回落。',
  '2. 读取 props：content / thinking / duration / cacheKey / defaultExpanded。',
  '3. 给出最小可运行示例。'
].join('\n')

const streamingContent = '正在核对 types/ai-reasoning.ts 的字段与默认值…'
</script>
