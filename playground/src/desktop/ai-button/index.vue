<template>
  <div class="demo">
    <section>
      <h3>基础用法 · 点击发起一次请求，结果从 success 事件取</h3>
      <div class="row">
        <u-input v-model="title" placeholder="点击右侧按钮生成标题" style="width: 280px" />
        <u-ai-button
          system-prompt="你是一个文案专家，用一句话输出商品推广标题，不超过 20 字"
          prompt="为一款轻量级开源电子表格组件写推广标题"
          @success="title = $event"
          @error="onError"
        />
      </div>
      <p class="tip">每次点击都是独立单轮请求，组件不保存历史；流式时用 @delta 增量拼接。</p>
    </section>

    <section>
      <h3>variant="pre-input" · 先经气泡补充输入，确认后再请求</h3>
      <div class="row">
        <u-input v-model="summary" placeholder="生成的摘要会回填到这里" style="width: 280px" />
        <u-ai-button
          variant="pre-input"
          system-prompt="你是一个文案专家，用一句话输出场景化摘要，不超过 30 字"
          :prompt="`为以下内容写摘要：${topic}`"
          @success="summary = $event"
          @error="onError"
        >
          <template #pre-input>
            <u-input v-model="topic" placeholder="要摘要的主题" style="width: 240px" />
          </template>
        </u-ai-button>
      </div>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { useConfig } from '@veltra/compositions'
import { UAiButton, UInput, message } from '@veltra/desktop'
import { shallowRef } from 'vue'

// 全局兜底服务商：playground 走同源 DeepSeek 代理，API Key 只在服务端
useConfig().setConfig({ ai: { url: '/ai/chat/completions', model: 'deepseek-v4-flash' } })

const title = shallowRef('')
const summary = shallowRef('')
const topic = shallowRef('')

function onError(error: Error) {
  message.error(error.message)
}
</script>
