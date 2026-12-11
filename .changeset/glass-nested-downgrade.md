---
'@veltra/styles': patch
---

修正毛玻璃嵌套降级与主题表面派生：

- `glass-surface` mixin 改为向直接子元素下发 `--u-glass-nested-filter` / `--u-glass-nested-bg`，嵌套的玻璃表面固定回落到页面顶层实底，不再依赖父容器类名逐条枚举；包含伪元素时跳过生成非法的 `::before > *` 选择器。
- `Theme.bg` 新增可选 `surfaceAlpha.{top,middle}`（0-100）。开启毛玻璃时 `--u-bg-surface-*` 按该值把 `bg.color.*` 合成为半透明，关闭或降级时回落实底；`frostedAcrylicTheme` 的 `bg.color.top` / `middle` 恢复为实色并声明 68 / 46，`loadTheme` 关闭全局毛玻璃时表面与侧栏表面同步回落。
- 新增不透明行态令牌 `--u-bg-color-row-stripe` / `--u-bg-color-row-hover`：基于 `bg.color.top` 沿 `hover` 方向按深浅系列限幅派生，主题半透明或不可解析时安全回退，避免表格固定列与半透明主题下透字。
- `frostedAcrylicTheme` 边框调整为 `border.color` 0.1 / `border.mutedColor` 0.18：结构分隔更通透，表单控件描边保持清晰。
