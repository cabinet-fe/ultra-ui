---
'@veltra/desktop': patch
'@veltra/compositions': patch
---

修复 UKanban 的两个拖拽缺陷：

- `change` 改为在一次拖拽真正结束后才触发，只触发一次。此前 `onSort` / `onTransfer` 在 dragover 阶段就会通知，消费者照文档「拖完落库」接入时会在拖拽中途回填 `columns`，松手后拖拽库仍写入旧对象，同一张卡片按 `cardKey` 渲染两份。**行为变更**：依赖「指针进入目标列即触发」的下游需改用 `update:columns`，或将落库逻辑放到拖拽结束后。
- 虚拟滚动下列在拖拽期间被外部整体替换（WS 推送 / 轮询刷新）不再整列消失：冻结窗口改为按 `cardKey` 重新绑定到新列表的等价卡片，此前按对象引用过滤会让源列渲染成空且松手后也无法恢复。

`@veltra/compositions` 补充重导出 `@formkit/drag-and-drop` 的 `state` 与 `isDragState`，供需要监听全局拖拽生命周期的组件使用。
