---
title: Ultra UI AI 对话集成场景
description: "端到端接入 @veltra/ai v3 AI 对话：Node 端（Hono）自建服务端代理持有 API Key（不下发浏览器），浏览器端 UAiChat + createOpenAITransport + defineTool 完整 SFC，以及 @veltra/ai/chat 纯无头 useChat 分支。"
aliases: [AI 对话, 聊天接入, 大模型接入, AI 助手, UAiChat]
keywords:
  [
    UAiChat,
    useChat,
    "@veltra/ai/chat",
    createOpenAITransport,
    defineTool,
    ChatTool,
    UseChatOptions,
    transport,
    providers,
    endpoint,
    models,
    parallel,
    needsConfirm,
    terminal,
    maxToolRounds,
    pendingInteractions,
    SSE,
    流式,
    服务端代理,
    Hono
  ]
---

# Ultra UI AI 对话集成场景

Ultra UI（`@veltra/*`）的 AI 对话方案：`@veltra/ai` 的 `UAiChat` 提供完整对话壳层，`createOpenAITransport` 对接 OpenAI 兼容接口（Responses API 优先、`chat/completions` 自动回退，内置指数退避重试与 `onRequest` 拦截钩子）。生产环境 `endpoint` 用相对路径指向自建服务端代理，API Key 仅留在服务端环境变量；自绘 UI 且零组件/样式依赖时改用 `@veltra/ai/chat` 的无头 `useChat`。

## 场景

- 何时用本方案：在业务前端接入流式 AI 对话窗并编排客户端工具（并行查询、审批确认、终结卡片），后端已有或可自建 OpenAI 兼容代理。
- 何时不用：会话状态、工具执行、审批与历史翻页全在服务端——改用 `createServerTransport`（见 `ai/use-chat.md`）；需要自定义局部输入卡或展示件——见 `ai/ai-composer.md` 与 `ai/ai-display-components.md`。

## 完整示例

服务端代理（Node，Hono 示意；Express / Koa 等价），Key 从环境变量读取并转发 SSE：

```ts
// server/ai-proxy.ts —— 浏览器只访问同源 /api/ai/chat/completions，Key 不出现在前端产物
import { Hono } from 'hono'

const UPSTREAM_BASE_URL = 'https://api.deepseek.com' // 按实际上游替换

export const aiProxyApp = new Hono()

aiProxyApp.post('/api/ai/chat/completions', async (c) => {
  const apiKey = process.env['AI_API_KEY'] // Key 只存在服务端环境变量
  if (!apiKey) {
    return c.json({ error: { message: '服务端未配置 AI_API_KEY' } }, 503)
  }

  const upstream = await fetch(`${UPSTREAM_BASE_URL}/chat/completions`, {
    method: 'POST',
    signal: c.req.raw.signal,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      Authorization: `Bearer ${apiKey}` // Key 只在服务端注入
    },
    body: JSON.stringify(await c.req.json())
  })

  if (!upstream.ok) {
    const text = await upstream.text().catch(() => '')
    // 上游错误原样透传，前端 transport 包装为 请求失败（<status>）：...
    return new Response(text, { status: upstream.status })
  }

  return new Response(upstream.body, {
    headers: { 'Content-Type': upstream.headers.get('content-type') ?? 'text/event-stream' }
  })
})
```

浏览器端完整 SFC：

```vue
<!-- src/views/AiChatPage.vue -->
<script setup lang="ts">
import {
  UAiChat,
  createOpenAITransport,
  defineTool,
  getMessageText,
  type ChatAssistantMessage
} from '@veltra/ai'
import { ref } from 'vue'

// 相对路径走同源代理；endpoint 以 /chat/completions 结尾时直接走 chat 模式
const transport = createOpenAITransport({
  providers: [
    {
      id: 'proxy',
      label: '业务代理',
      endpoint: '/api/ai/chat/completions', // 不传 apiKey
      models: [{ id: 'deepseek-chat', label: 'DeepSeek Chat', contextWindow: 64000 }]
    }
  ],
  retry: { maxRetries: 2, baseDelayMs: 500 }
})

const model = ref(transport.defaultModel)

// 发给模型的只有 name / description / parameters；execute 仅在本端执行
const lookupOrder = defineTool<{ orderId: string }, { orderId: string; status: string }>({
  name: 'lookupOrder',
  description: '按订单号查询订单状态',
  parallel: true, // 相邻 parallel 工具并发执行
  summarize: (args) => (args?.orderId ? `订单 ${args.orderId}` : ''),
  parameters: {
    type: 'object',
    properties: { orderId: { type: 'string' } },
    required: ['orderId']
  },
  execute: async ({ orderId }) => {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`)
    if (!res.ok) throw new Error(`查询失败（${res.status}）`)
    return res.json()
  }
})

const deleteFile = defineTool<{ path: string }, { ok: boolean }>({
  name: 'delete_file',
  description: '删除指定路径的文件',
  needsConfirm: true, // 在输入框上方停靠区弹出审批横幅，批准后才执行
  parameters: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] },
  execute: async ({ path }) => {
    const res = await fetch('/api/files', { method: 'DELETE', body: JSON.stringify({ path }) })
    if (!res.ok) throw new Error(`删除失败（${res.status}）`)
    return { ok: true }
  }
})

const tools = [lookupOrder, deleteFile]

const onFinish = (msg: ChatAssistantMessage) => {
  console.log('本轮完成：', getMessageText(msg))
}
</script>

<template>
  <!-- 组件根节点 height: 100%，父级必须给明确高度 -->
  <div style="height: 100vh">
    <UAiChat
      v-model:model="model"
      :transport="transport"
      :tools="tools"
      system-prompt="你是业务助手"
      :max-tool-rounds="10"
      @finish="onFinish"
      @error="(err: Error) => console.error(err.message)"
    />
  </div>
</template>
```

期望结果：输入消息回车后流式输出；模型并发调用多个 `lookupOrder` 时并行执行并把结果经 `toWireMessages` 回灌模型继续生成；`delete_file` 先在输入区上方停靠审批横幅。代理未配 Key 时报错 `请求失败（503）：...`。

## 要点说明

- `transport` 是 `UAiChat` / `useChat` 的必填项。`createOpenAITransport({ providers })` 支持裸 base URL 自动探测（`<base>/responses` -> `<base>/chat/completions` -> `<endpoint>`），命中 2xx 后按 Provider 记忆；模型 `id` 必须跨 Provider 全局唯一；`UAiChat` 未显式传 `:models` 时自动回落读取 `transport.models`。
- Key 隔离：浏览器端 `endpoint` 使用同源相对路径且省略 `apiKey`，服务端代理从环境变量读取 Key 注入 `Authorization: Bearer`。
- 工具编排与有序 `parts`：使用 `defineTool` 声明强类型参数与返回值，组件内部自动完成多轮工具调用、相邻 `parallel: true` 并发批处理、`needsConfirm` 底部停靠审批、`terminal: true` 终结收敛与 `maxToolRounds`（默认 10）轮次兜底。单轮助手消息把 `reasoning` / `tool` / `text` 按顺序累积在 `ChatAssistantMessage.parts` 中，不生成独立 `role: 'tool'` 消息。
- 无头 `@veltra/ai/chat` 分支：自绘 UI 直接从 `@veltra/ai/chat` 导入 `useChat(options: UseChatOptions)`，零组件与样式依赖；通过 `pendingInteractions` + `respondInteraction(id, ok, value?)` 统一处理审批、提问与自定义交互，用 `getMessageText(msg)` / `getMessageToolCalls(msg)` 读取内容。
- 前置与样式：应用入口必须执行 `import '@veltra/styles/normalize'` 与 `loadTheme()`；组件样式随 `import { UAiChat } from '@veltra/ai'` 自动按需加载；父容器必须给出明确高度。

## 注意事项

> [!WARNING]
>
> - **v3 无头签名变更**：无头 Hook 签名为 `useChat(options: UseChatOptions)`（传 `transport` / `tools` / `onError`），**不是**旧版 `useChat({ props, emit })`，也不是 React AI SDK 的 `useChat`。
> - **禁止把 API Key 编进前端**：不得在前端代码中填写 `apiKey`，也不得通过 `VITE_*` 环境变量暴露上游 Key。
> - **传输层形态**：旧的单字段 `{ endpoint, apiKey, model }` 配置已删除；必须使用 `createOpenAITransport({ providers })`、自定义 `ChatTransport` 或服务端 `createServerTransport(adapter)`。
> - **工具字段可见范围**：发给模型的只有 `name` / `description` / `parameters`；`execute` / `parallel` / `needsConfirm` / `terminal` / `render` / `summarize` 仅在本端生效。
