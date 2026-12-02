---
'@veltra/desktop': patch
'@veltra/mobile': patch
---

修复 `UCard` 嵌套时「只有透明、没有毛玻璃」的问题。

此前嵌套在卡片或弹层（`u-dialog` / `u-drawer` / `u-dropdown` / `u-tip` / `u-message-confirm` / `um-sheet`）内部时，规则只把 `backdrop-filter` 置为 `none`，背景仍保留 90% 半透明的 `--u-bg-surface-top`，渲染成一块既不透亮也不磨砂的平色块，与文档「毛玻璃关闭时回落 `--u-bg-color-top`」的契约不符。现在嵌套场景整条玻璃链一起回落：背景换成不透明的 `--u-bg-color-top`，`backdrop-filter: none`。

