---
'@veltra/desktop': patch
'@veltra/mobile': patch
'@veltra/ai': patch
---

修复组件样式引用了主题未定义 token、弹出层字号失效与第三方 `color-mix` 前景色丢失的问题。

- `UFormItem` / `UPaginator` 的字号改用 `--u-font-size-main-<size>`：此前引用的 `--u-form-component-font-size-*` 在主题里从未定义，且未带回退，实际取不到值。
- `UDivider` 的垂直/带文字间距与 `UAnchor` 的字号补齐 size 参数：`fn.use-var(gap)`、`fn.use-var(font-size-main)` 会编译成 `var(--u-gap)` / `var(--u-font-size-main)`，而主题只输出带尺寸后缀的版本，这些 token 解析为空。
- `UFormItem` 的 tips 字号改由 `UTip` 的 `size` 档承载：`UTip` 的内容 teleport 到 `#pop-container`，`__tips` 上的祖先尺寸选择器命中不到；`TipProps` 同步新增 `size`。
- `UFormItem` 与 `UForm`（移动端）的卡片底色改用已定义的 `--u-bg-color-top`：`fn.use-var(bg-color)` 指向不存在的 `--u-bg-color`。
- `UAiBubble` 为 markstream diff 折叠行补实色回退：库用 `color-mix(in lab, ...)` 派生文字色，Chrome 103 不支持该语法，整条声明失效导致该行文字色丢失。
