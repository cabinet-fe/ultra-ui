# @veltra/ai

面向 Vue 3 的 AI 对话能力包：提供开箱即用的 `UAiChat` 壳层、17 个独立可组合的 `UAi*` 组件，以及零 UI 依赖的无头对话核心 `@veltra/ai/chat`。

## 客户端驱动（OpenAI 兼容）

使用 `createOpenAITransport` 对接 OpenAI Responses API（优先）或 `chat/completions`（自动回退），配合 `defineTool` 定义强类型本地工具。助手消息采用有序 `parts` 模型（`text` / `reasoning` / `tool` / `custom`），支持相邻 `parallel: true` 工具并行执行与流式工具参数增量。

```vue
<script setup lang="ts">
import { UAiChat, createOpenAITransport, defineTool } from '@veltra/ai'

const transport = createOpenAITransport({
  providers: [
    {
      id: 'proxy',
      label: '业务代理',
      endpoint: '/api/ai/v1',
      models: [{ id: 'gpt-5', label: 'GPT-5', contextWindow: 400000 }]
    }
  ],
  retry: { maxRetries: 2, baseDelayMs: 500 }
})

const lookupOrder = defineTool<{ orderId: string }, { status: string }>({
  name: 'lookupOrder',
  description: '按订单号查询状态',
  parallel: true,
  parameters: {
    type: 'object',
    properties: { orderId: { type: 'string' } },
    required: ['orderId']
  },
  execute: async ({ orderId }) => (await fetch(`/api/orders/${orderId}`)).json()
})
</script>

<template>
  <div style="height: 100vh">
    <UAiChat :transport="transport" :tools="[lookupOrder]" />
  </div>
</template>
```

## 纯无头用法（`@veltra/ai/chat`）

自绘 UI 或非组件场景直接从 `@veltra/ai/chat` 导入 `useChat` 与消息辅助函数，不引入任何组件或样式：

```ts
import {
  useChat,
  createOpenAITransport,
  getMessageText,
  getMessageToolCalls
} from '@veltra/ai/chat'

const transport = createOpenAITransport({
  providers: [{ id: 'proxy', endpoint: '/api/ai/chat/completions', models: [{ id: 'gpt-5' }] }]
})

const chat = useChat({
  transport,
  systemPrompt: '你是业务助手',
  onError: (err) => console.error(err)
})

chat.send('你好')
// 通过辅助函数读取有序 parts 内容：getMessageText(msg) / getMessageToolCalls(msg)
```

## 服务端驱动（`createServerTransport`）

状态、工具执行与审批由服务端托管时，实现 `ChatSessionAdapter` 并通过 `createServerTransport(adapter)` 包装。包内自动处理 `seq` 乱序校验、断线 `fetchHistory({ afterSeq })` 补拉、动作去重与 `foldSessionEvent` 状态折叠：

```ts
import { createServerTransport, defineToolMeta, type ChatSessionAdapter } from '@veltra/ai'

const transport = createServerTransport(adapter satisfies ChatSessionAdapter)
const tools = [defineToolMeta({ name: 'searchDocs', label: '检索文档' })]
```

Session 模式下 `tools` 仅作为可选渲染元信息（`ChatToolMeta`），未注册工具名自动走通用工具卡片。

## 本包不含 bedrock / DSH 桥

不实现、不导出 `createBedrockTransport`。DeepSeek harness（DSH）的 HTTP/WS 与 bedrock 适配由业务仓库提供 `ChatSessionAdapter`。
