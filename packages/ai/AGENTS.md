# AGENTS.md — @veltra/ai

AI 能力包：`UAiChat` 组合壳层、17 个可脱离它独立使用的 L1/L2 组件、与 UI 解耦的 `useChat()` 状态机、可插拔 transport。

## 结构

```text
src/
├── chat/         # 对话核心域（UI 无关，禁止 import 组件）
├── providers/    # 模型提供商配置类型
├── tools/        # 内置工具注册域（可依赖 components/）
├── components/   # 只放 UI，逻辑经 chat/ 复用；_shared/ 内部共享不导出
├── types/        # ai-*.ts 对应各组件 Props / Emits / Exposed
└── index.ts
```

新增能力开新顶层域目录，不要塞进组件目录。

## 硬约束

- **导出边界**：主入口只导出 17 个独立组件、`UAiChat`、`createQuestionToolMeta`、`chat/` 模块与公开类型。**不导出** `createBuiltinTools`、`createAskQuestionTool`、`readFileAsAttachment`、`UAiOrb`、`reply-tool.vue`、`_shared`、`types/ai-orb.ts`。对 tools 用显式 `export` 而非 `export type *`（后者会泄漏 `createBuiltinTools` 的类型）。
- **独立组件必须能单挂**：17 个组件在无 `AiChatDIKey` 时完整可用，统一 `inject(AiChatDIKey, undefined)`。显式 `props` / `emits` / `slots` 优先于 DI 回落；带父级回落的事件（`open-panel`、`preview-image`、`preview`）先 `emit`，仅在 `instance?.vnode.props` 未绑定监听器时才调 `di?.xxx`，避免重复触发。`UAiMessageList` 向下 `provide` 合并后的插槽与工具配置，使独立挂载时也能支撑内部子组件。
- **Teleport 面板样式**：用 `UDropdown` 且面板挂 popper 的组件（`ai-context-picker`、`ai-context-usage`、`ai-model-picker`、`ai-reasoning-picker`），面板选择器 `#{fn.bem($root-name, panel)}` 必须定义在 `@include m.b(...)` 之外的样式文件顶层，否则命中不到 Teleport 后的 DOM。
- **800px 限宽只属 `ai-chat`**：居中限宽（`@mixin bounded-column`）与吃掉横向 padding 的负边距滚动条定位仅 `ai-chat` 壳层使用。独立 L1/L2 组件默认 `width: 100%; box-sizing: border-box;`（行内触发器、浮动导航指示器除外），禁止写死 `max-width: 800px` 或负边距。
- **`UAiComposer` 全插槽化**：`#toolbar` / `#toolbar-left` / `#toolbar-right` / `#action` / `#header` / `#attachments`。默认只给文本域、附件预览、发送/停止，**不含**清除会话、上下文拾取器、用量环、模型/推理选择器——那些由 `UAiChat` 或宿主装配进插槽。
- **不引入 ai-sdk 等第三方**：OpenAI 兼容协议（请求体构造 + SSE 解析 + 错误处理）复用 `@veltra/utils`，工厂放 `chat/transports/`。**不实现、不导出** `createBedrockTransport`——DSH / bedrock 的 HTTP/WS 由其它仓库写 adapter。
- **工具串行执行**（保持结果与调用顺序一致）；循环 / 泵取用递归或 Promise 链，不用 await-in-loop。
- **样式**：一级 `*.vue` 的 script 首部 `import './style'`；`style.ts` 只引本组件真实用到的桌面组件样式、动画样式、直接子组件样式与 `./style.scss`。跨包导入 desktop 用 `import { UButton } from '@veltra/desktop'`，样式副作用用 `'@veltra/desktop/components/<dir>/style'`。`bun run style:check` 校验约定。
- 文字扫光用 `@veltra/styles/animations` 的全局类 `u-shine`。

## 语义

- **双 transport**：`useChat` 按 `isServerTransport(transport)` 运行时分流。
  - 函数型（`createOpenAITransport`）：发全量历史、执行 `tool.execute`、本地队列与 `needsConfirm`；注入内置工具，同名内置覆盖 `props.tools`。
  - `ChatSessionTransport`（`kind: 'session'`，由 `createServerTransport(adapter)` 得到）：只把动作打到远端，不发历史、不跑客户端工具循环、不把 `maxToolRounds` 当停止条件。
  - `ChatSessionAdapter` 只做协议翻译。seq 乱序丢弃、`open` disposer、断线后 `fetchHistory` 补拉再 fold、动作 in-flight 去重都在 `createServerTransport` 内完成。
- **session 下 tools**：`tools` 为 `(ChatTool | ChatToolMeta)[]`。session 只按 `name` 查 icon/label/render，忽略 `execute` / `needsConfirm` / `terminal`。无 meta 或无 `render` 时走**通用工具视图**：任意未知工具名都渲染卡片，不得空白、不得 throw、不得出「未找到工具」类文案。服务端 `question/requested` 带 `callId` 时，对应 `tool/call` 自动转流内 `UAiQuestionCard`（不进步骤容器、切断前后步骤组）。
- **工具数据展示**：通用视图直接以浅底圆角等宽 `<pre>` 展示参数 / 结果 / 错误 / `view` 原文，不渲染标题栏、不做结构化拆分与「原始 / 整理」切换。折叠头右侧给一句话摘要（优先 command/path/query），单标量或空参数已被头部覆盖时省去参数块。工具名未知时标题仍用原名，便于对日志。
- **多 Provider**：`createOpenAITransport({ providers })` 按 `request.model` 路由，模型 id 须跨 Provider 全局唯一；返回值挂只读 `.models` / `.defaultModel`。旧的单字段 `{ endpoint, apiKey, model }` 已移除。
- **响应协议（responses 优先）**：`ChatProvider.mode` 为 `'responses'` 或 `'chat'`；缺省 auto——endpoint 按后缀识别，裸 base URL 优先请求 `/responses`，404 / 405 回退 `/chat/completions` 与原地址，命中 2xx 后按 Provider 记忆（WeakMap）。responses 模式：systemPrompt 写 `instructions`，消息转 `input` 项，工具扁平，缺省推理等级写 `body.reasoning.effort`；`response.failed` / `error` 与流异常统一经 `onError`。
- **模型与推理选择**：`UAiReasoningPicker` 在 `levels.length > 1` 时渲染；`ChatModel.description` 为面板副标题；切换模型时 `useChat` 自动校正推理等级，选中值经 `model` / `reasoningLevel` 逐轮下发。
- **工具循环收敛**：`maxToolRounds`（默认 10）限制单次发送的最大生成轮次，超限即 finish。`ChatTool.terminal` 执行成功后对话终结（结果仍入历史，失败 / 拒绝照常回灌），配合 `render` 实现「工具 UI 即答复」。两类结束都发 `finish`。
- **侧边面板**：`ChatTool.renderTo: 'panel'` 把 render 渲染到 `UAiSidePanel`，契约同卡片 render。`UAiChat` 中新面板调用自动打开并聚焦，卡片 body 只留「查看面板」（`open-panel` 事件或 DI `openPanel`）。布局基于 `ULayout`（会话区 ≥360px、面板 ≥320px）；`panelWidth` 指定默认宽度（缺省平分），`panelTitle` 缺省 `label ?? name`。全屏态铺满 `position: relative` 父容器，切 `toolCall.id` 自动退出。
- **待发送队列**：会话进行中 `send` 入 `queue` 不丢弃，finish 后 FIFO 接续；`startQueued(id)` 中断并插队；`enqueue(content, attachments?, beforeId?)` 支持锚点插入；`abort()` / 出错时队列保留不自动接续；`clear()` 连队列一起清并重置 token 统计。
- **Token 用量**：chat 取 SSE 末包 `usage`（需 `stream_options.include_usage`），responses 取 `response.completed` / `incomplete` 事件的 `usage`；解析 `prompt/completion/total` 与缓存命中/未命中字段，未返回则不展示、不补 0。`useChat` 维护 `tokenUsage`（会话）、`lastTurnUsage`（当前用户轮，含工具多轮）、`lastRequestUsage`（最近单次请求）。`UAiContextUsage` 按 `totalTokens / contextWindow` 填充，模型未声明则空环；数字 ≥1000 用 K、≥100 万用 M，最多 1 位小数。

## 依赖要点

`smooth-mark` 为流式/全量 markdown 解析与渲染分发引擎（零运行时依赖、无内置 CSS，内部渲染器位于 `components/_shared/markdown/`）；其余 peer 见 `package.json`。

## 验证

```bash
bun run lint && bun run style:check
vp test run chat
vp pack -F @veltra/ai
```
