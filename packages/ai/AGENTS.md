# AGENTS.md — @veltra/ai

AI 能力包（v3）：纯无头对话核（`@veltra/ai/chat`）、`UAiChat` 组合壳层与 17 个独立 L1/L2 组件。

## 结构与导出边界

- 目录：`src/chat/`（纯无头对话域，零 UI / 样式依赖，禁止 import `components/`）、`src/providers/`（服务商类型）、`src/tools/`（无头工具工厂，可被组件层注入 `render`）、`src/components/`（UI 组件，`_shared/` 内部共享不直出）、`src/types/`（`ai-*.ts` 类型）。新增能力开新顶层域目录。
- **双入口**：
  - `@veltra/ai/chat`（`./chat`）：纯无头入口，导出 `useChat`、`createOpenAITransport`、`toWireMessages`、`createServerTransport`、`isServerTransport`、`createFoldState`、`foldSessionEvent`、`defineTool`、`defineToolMeta`、消息辅助函数（`getMessageText` / `parseToolArgs` 等）及 `chat/types` 类型。
  - `@veltra/ai`（`.`）：在 `./chat` 基础上导出 `UAiChat`、17 个独立 `UAi*` 组件、`useChatPanel`、`useQueueEditor`、`createQuestionToolMeta`（默认装配 `AskQuestionRender`）、`DEFAULT_AI_LOCALE`、`resolveLocale`、`DEFAULT_EXTENSIONS`、`sanitizeUrl`、`serializeTableMarkdown` 与公开类型。
- **禁止导出**：`createAskQuestionTool`、`AskQuestionRender`、`AiMarkdown`、`UAiOrb`、`reply-tool.vue`、`AiChatDIKey`、`_shared` 其余内部实现。`tools` 须显式 `export`，禁止 `export type *` 泄漏无头工具内部类型。

## 硬约束

- **有序 `parts` 消息模型**：`ChatMessage = ChatUserMessage | ChatAssistantMessage`，不再存在独立 `role: 'tool'` 消息与 `contentOffset`。助手消息按时间线顺序在 `parts` 中累积 `text` / `reasoning` / `tool` / `custom` 片段；`toWireMessages` 负责将跨多轮工具的 `parts` 展开为多段 `assistant + tool` wire 消息。
- **无头 `useChat` 与 `builtinTools`**：`useChat(options: UseChatOptions)` 零 UI 依赖，不再接受 `{ props, emit }`，也不自动注入 `askQuestion`。`builtinTools` 由壳层按需注入（`UAiChat` 在函数 transport 且 `builtinTools !== false` 时默认注入带 `AskQuestionRender` 的 `askQuestion`，同名优先于 `tools`）；`models` 缺省自动回落至 `transport.models`。
- **统一交互协议 `ChatInteraction`**：审批（`approval`）、提问（`question`）、自定义（`custom`）在客户端与 Session 模式下同构，统一进 `pendingInteractions` 并经 `respondInteraction(id, ok, value?)` 响应（工具执行内经 `ctx.requestInteraction` 挂起）。`UAiChat` 将提问与审批统一停靠在输入区上方，经 `dockedInteractionCallIds` 抑制流内工具卡与提问卡重复渲染交互控件；独立挂载子组件时保留内联交互与 `filterUnlinked` 默认行为。
- **工具执行与流式增量**：
  - `ChatTransportHandlers.onToolCallDelta` 与 Session `tool/call-delta` 实时推送参数增量，工具初始为 `status: 'streaming'`，完整 `onToolCall` / `tool/call` 到达后转 `pending`。
  - 相邻 `parallel: true` 工具按批次 `Promise.all` 并行执行，普通工具串行执行；多轮泵取用递归或 Promise 链，禁止 await-in-loop。执行与 `AbortSignal` 竞速。
  - `render` / `#tool-<name>` 统一接收 `{ toolCall, args, result }`（已解析强类型入参）。
- **`UAiContextPicker` 纯拾取职责**：只负责展示选项与文件选择器并派发原始 `pick-files(File[])` / `select(item)`，不做文件读取或大小校验；本地文件解析与 `attachment-error` 上报由 `UAiComposer.addFiles` 承担。
- **`UAiComposer` 全插槽化**：默认只提供文本域、拖拽/粘贴附件、附件预览与发送/停止；清除确认、上下文拾取、用量环、模型/推理选择器由 `UAiChat` 或宿主装配进 `#toolbar-left` / `#toolbar-right`。
- **`AiMarkdown` 流式封口与扩展**：流式转终态若内容以前缀衔接，原地调用 `engine.end()` 封口保留已有 AST/DOM，禁止整树重 parse 闪烁。语法扩展支持 `extraExtensions` 在 `DEFAULT_EXTENSIONS` 上增量追加（`extensions` 全量覆盖）；`highlightCode` / `renderMath` 仅返回 `{ html }`（`AiMarkdownTrustedHtml`）才走 `innerHTML`，默认不启用 raw `html()`。
- **独立组件与布局边界**：17 个独立组件无 `AiChatDIKey` 时须完整可用，统一 `inject(AiChatDIKey, undefined)`，显式 props/emits/slots 优先；`800px` 限宽与负边距滚动条仅属 `UAiChat`，窄容器（`< 680px`）侧面板自动降级为浮层抽屉。Teleport 下拉面板选择器 `#{fn.bem($root-name, panel)}` 须定义在 `@include m.b(...)` 之外。
- **视觉 Token 铁律**：禁止用 `text-color, assist`（辅助浅灰）绘制任何可读文案或默认图标；常规副文案、占位与默认图标使用对比度达标的中性文字 token（`second` / `placeholder` / `title` 等语义层级）。文字扫光统一用 `@veltra/styles/animations` 的 `u-shine`。
- **零第三方 AI SDK 与无 bedrock 桥**：OpenAI 协议（Responses API 优先、chat/completions 兜底、重试与 `onRequest` 钩子）复用 `@veltra/utils`；不实现、不导出 `createBedrockTransport`，由外部仓库提供 `ChatSessionAdapter`。
- **样式副作用**：一级 `*.vue` 首部 `import './style'`，`style.ts` 只引实际用到的组件/动画样式；运行 `bun run style:check` 校验。

## 语义速记

- **双 Transport 分流**：`isServerTransport(transport)` 判定。函数型跑客户端全量历史 + 工具循环（受 `maxToolRounds` 默认 10 与 `terminal` 收敛）；`createServerTransport(adapter)` 负责每连接独立 `seq` 校验、断线 `fetchHistory({ afterSeq })` 补拉、`send`/`cancel` 互斥、`respond` 按 `rpcId` 去重、`selectModel` latest-wins。
- **未知工具兜底**：Session 或无 `render` 工具一律走通用等宽 `<pre>` 卡片，不得空白、不得 throw；工具名保持原样便于对日志。
- **队列与编辑**：会话中 `send` 入队，自然完成 FIFO 接续，`abort`/`error` 保留队列；`useQueueEditor` 负责取回编辑并按原锚点保留附件放回。

## 验证

```bash
bun run lint && bun run style:check
vp test run chat
vp pack -F @veltra/ai
```
