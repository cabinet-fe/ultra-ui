---
"@veltra/ai": major
---

拆出 `@veltra/ai/chat` 纯无头入口并将消息模型改为有序 `parts`：

- 新增 `@veltra/ai/chat` 纯无头入口，`useChat` 改为接收 `UseChatOptions`，与组件和样式零耦合；`UAiChat` 按需注入内置问答工具。
- 消息模型改为有序 `parts`（`text` / `reasoning` / `tool` / `custom`），移除独立 `tool` 消息与 `contentOffset`，由 `toWireMessages` 展开多轮工具消息。
- 统一 `ChatInteraction` 处理审批、提问与自定义交互，支持流式工具参数、相邻 parallel 工具并发及 `UAiChat` 底部停靠交互。
- 移除 `UAiOrb` 公开入口与 `reply-flow`。

迁移方式：无头对话逻辑改为从 `@veltra/ai/chat` 导入 `useChat` 并传入 `UseChatOptions`；消费消息内容时改为遍历 `message.parts`（按 `type` 区分 `text` / `reasoning` / `tool` / `custom`）。
