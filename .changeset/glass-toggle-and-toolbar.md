---
"@veltra/styles": minor
"@veltra/desktop": minor
"@veltra/mobile": minor
---

预设主题默认开启轻毛玻璃：`bg.filter` 默认 `blur(12px) saturate(150%)`，`dialog`、`drawer`、`bottom-sheet`、`message-confirm`、`message` 等浮层改用半透明表面 + `backdrop-filter`，`--u-bg-surface-top` / `--u-bg-surface-middle` 随之转为 `rgba()`；关闭毛玻璃时回落为不透明实色。

新增全局毛玻璃开关：`loadTheme` 第二参数支持 `boolean` 或 `{ transition?, glass? }`，`glass` 省略时沿用当前状态，并同步 `html[data-glass]`、导出只读响应式状态 `glassEnabled`。开关只改变渲染结果，不修改主题对象的 `bg.filter`。

```ts
// 旧：第二参数只能控制过渡动画
loadTheme(theme, false)
// 新：传对象可同时控制过渡与毛玻璃
loadTheme(theme, { transition: false, glass: false })
```

`UTheme` 移除毛玻璃开关与 `toggleGlass` 事件（改由 `loadTheme` 的 `glass` 统一控制），毛玻璃分组仅在全局开启时显示模糊强度与饱和度两个滑块。

新增 `UToolbar` 胶囊工具栏：`items` 支持 `'|'` 分隔线以及 `icon` / `label` / `tip` / `disabled`，`direction="vertical"` 时隐藏文字改用 Tooltip，`magnify` 开启 Dock 式指针邻近放大。

移除 `UButtonGroup`（`@veltra/desktop` 不再导出该组件与 `<u-button-group>` 标签）：

```vue
<!-- 旧 -->
<u-button-group v-slot="{ props }" size="small">
  <u-button v-bind="props">剪切</u-button>
  <u-button v-bind="props">复制</u-button>
</u-button-group>

<!-- 新：图标 / 图文工具组用 UToolbar，并列常规按钮用 USpace -->
<u-toolbar :items="items" size="small" />
```

修复默认灰底按钮的悬停样式覆盖语义色按钮（`type="primary"` 等）hover 底色的问题；默认按钮背景改由 `color.default` 派生，`iris` 主题保留纯白并单独覆盖悬停色。
