<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 环的占比取 last-request-usage.totalTokens / context-window</h3>
      <div class="row">
        <UAiContextUsage :usage="usage" :last-request-usage="usage" :context-window="128_000" />
        <span class="hint">悬停展开「上下文占用 + 总 / 输入 / 输出」</span>
      </div>
    </section>

    <section>
      <h3>detail · 额外列出有数据的缓存命中 / 未命中</h3>
      <div class="row">
        <UAiContextUsage :usage="usage" :last-request-usage="usage" :context-window="128_000" />
        <UAiContextUsage
          :usage="usage"
          :last-request-usage="usage"
          :context-window="128_000"
          detail
        />
      </div>
      <p class="tip">
        占比口径是最近一次请求，不是会话累计；缺 contextWindow 或 last-request-usage 时环始终为空。
      </p>
    </section>

    <section>
      <h3>默认插槽 · 自绘面板，作用域给 contextText 与 rows</h3>
      <UAiContextUsage :usage="usage" :last-request-usage="usage" :context-window="128_000" detail>
        <template #default="{ contextText, rows }">
          <div class="stack" style="padding: 8px; font-size: 12px">
            <strong>{{ contextText }}</strong>
            <span v-for="row in rows" :key="row.label">{{ row.label }}：{{ row.value }}</span>
          </div>
        </template>
      </UAiContextUsage>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { type ChatTokenUsage, UAiContextUsage } from '@veltra/ai'

const usage: ChatTokenUsage = {
  promptTokens: 61_000,
  completionTokens: 9_400,
  totalTokens: 70_400,
  cacheHitTokens: 12_000,
  cacheMissTokens: 49_000
}
</script>
