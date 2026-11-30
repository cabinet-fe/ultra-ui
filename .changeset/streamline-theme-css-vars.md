---
"@veltra/styles": minor
"@veltra/desktop": minor
"@veltra/mobile": minor
"@veltra/sheet": minor
---

精简主题 CSS 变量注入体系：全局 token 收拢至约 93–95 个，核心 15 色改为输出 `--u-*-rgb` 三元组配合 `rgba()` 透明叠层；不再向 `html` 预生成 `-a-*`、`-light-*` / `-dark-*`、`-alpha` 变量及默认组件级变量（改由各组件样式按需 fallback，主题对象显式声明时才覆写）；`@veltra/styles/theme` 移除 `componentCssVarsLight` / `componentCssVarsDark` / `componentCssVarsLightDecls` / `componentCssVarsDarkDecls` 导出。

```css
/* 旧：直接引用预生成的 alpha token */
background-color: var(--u-color-primary-a-16);
/* 新：基于 RGB 三元组组合透明色 */
background-color: rgba(var(--u-color-primary-rgb), 0.16);
```

```scss
// SCSS 中改用 fn.alpha($token, $opacity) 或 fn.color-a($basename, $alpha, $nodes...)
background-color: fn.alpha(color-primary, 0.16);
background-color: fn.color-a(color, 16, primary);
```

新增语义变量 `--u-color-on-primary`、`--u-color-primary-text`、`--u-bg-color-selected`、`--u-bg-color-option-hover`、`--u-bg-color-option-selected`、`--u-alpha-subtle`；`Theme` 新增可选字段 `color.onPrimary` 与 `bg.color.selected`；`@veltra/styles/theme` 新增 `parseColorToRgb` 与 `colorToRgbString`；SCSS 新增 `fn.alpha($token, $opacity)`。
