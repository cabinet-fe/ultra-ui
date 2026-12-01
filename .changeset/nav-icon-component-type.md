---
'@veltra/desktop': patch
---

放宽导航图标类型并补充说明：`NavItem.icon` 的组件分支由 `DefineComponent` 改为 `Component`，与 `UButton` / `UToolbar` / `UContextmenu` 等组件 `icon` 字段一致，宿主传 `@veltra/icons` 图标不再需要 `as DefineComponent` 强转。运行时行为不变，字符串仍按图片 URL 渲染为 `<img>`。
