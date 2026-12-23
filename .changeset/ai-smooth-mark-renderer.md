---
"@veltra/ai": major
---

迁移至 `smooth-mark` 并重构 Markdown 渲染层：

- `UAiChat`、`UAiMessageList`、`UAiBubble` 的 `rendererProps` 由 `Record<string, unknown>` 收紧为强类型 `AiMarkdownOptions`。
- 移除 `markstream-vue` 依赖，内置增量流式 `AiMarkdown` 内核与代码块、表格（标准 GFM 复制）、列表、任务框、提示容器、图片、公式渲染组件，正文图片点击接入 `preview-image`。

迁移方式：宿主若曾向 `rendererProps` 透传 `markstream-vue` 专有属性，改为通过 `rendererProps.renderer` 覆写对应节点。
