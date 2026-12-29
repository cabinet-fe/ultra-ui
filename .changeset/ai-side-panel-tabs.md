---
"@veltra/ai": minor
---

新增侧边面板多标签切换与单标签关闭能力：

- `UAiSidePanel` 新增 `tabs`、`v-model:active-tab`、`tabsClosable` props 与 `close-tab` 事件，并导出 `AiSidePanelTab` 类型；传入非空 `tabs` 时在面板头部渲染水平标签栏，全屏模式下切换标签保持全屏，默认插槽新增 `activeTab` 参数。
- `useChatPanel` 新增 `toolIcons`、`toolIconMatcher` 选项与 `openPanelCalls`、`panelTabs`、`closeTab` 返回值，`UAiChat` 默认接入侧边面板多标签栏，支持切换、单个关闭标签以及通过工具卡片「查看面板」恢复已关闭标签。
