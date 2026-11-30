---
"@veltra/desktop": patch
"@veltra/mobile": patch
---

修复 `UCheckbox` 与 `USwitch` 在只读态被点击后未回拨原生输入框状态，导致解除只读后首次点击无响应的问题。

修复 `vLoading` 宿主容器内部 DOM 被外部清空后遮罩无法重新挂载的问题。

修复 `UDialog` 与 `UDrawer` 在关闭退场动画未完成时重新打开导致状态卡死或重复触发 `closed` 的问题。

修复 `UFloatButton` 指针快速划过时延迟展开悬停菜单的问题，以及移动端 `UFormItem` 在不支持 `:has()` 的浏览器（Chrome 102+）下文本域对齐与禁用态样式失效的问题。
