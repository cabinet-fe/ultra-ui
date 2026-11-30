---
'@veltra/desktop': patch
'@veltra/mobile': patch
---

`UBadge` 新增角标定位：`position` 选择四角（默认 `top-right`），`offset` 以 `[x, y]` 微调位移，`inset` 将角标收进宿主边界内，避免被 `overflow: hidden` 裁剪，`overlap="circular"` 使角标贴合圆形头像或按钮。省略默认插槽时改为行内独立展示。
