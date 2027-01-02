---
title: '--u-* 设计令牌 CSS 变量参考'
description: '@veltra/styles 注入到 html 的精简 --u-* CSS 变量（110 个以内）：基础语义色、背景分层、文字色、边框、阴影、圆角、字号、动效、15 个 RGB 三元组、核心语义派生 token 与 nav 侧栏外观；组件级变量由组件内 fallback 与主题按需覆写承载。'
aliases: [设计令牌, tokens, CSS 变量, css 变量, var(--u-, 主题变量, 样式变量]
keywords:
  [
    --u-color-primary,
    --u-color-primary-rgb,
    --u-color-on-primary,
    --u-color-primary-text,
    --u-bg-color-selected,
    --u-bg-color-row-stripe,
    --u-bg-color-row-hover,
    --u-nav-bg-color,
    --u-nav-surface-overlay,
    data-nav-variant,
    data-nav-surface,
    navSurfaceTone,
    --u-focus-ring,
    --u-border,
    --u-shadow,
    --u-text-color-title,
    --u-radius-default,
    use-var,
    color-a,
    component-var,
    cssVar,
    alpha,
    RGB三元组,
    圆角,
    阴影,
    暗色模式,
    侧栏导航,
    菜单深浅,
    主题定制,
    自定义样式,
    面板样式,
    边框,
    背景色,
    文字色
  ]
---

# --u-* 设计令牌 CSS 变量参考

`--u-*` 是 Ultra UI 全部组件消费的设计令牌：`loadTheme()`（来自 `@veltra/styles/theme`）把基础 token、15 个 RGB 三元组、核心语义派生 token 与 nav 侧栏外观写入 `html`（默认 110 个以内全局变量）。组件级变量默认通过各组件 `style.scss` 内的 `fn.component-var(comp, prop, fallback)` 内联，显式覆盖值写入 `html`。实心按钮也会按对比度自动补充文字色与悬停叠层。不调用 `loadTheme` 时 `--u-*` 为空，组件没有颜色。

## 快速上手

先在入口加载主题，再按场景用三种方式引用 token：

```ts
// src/main.ts —— 前置：不执行则所有 --u-* 变量为空
import '@veltra/styles/normalize'
import { loadTheme } from '@veltra/styles/theme'

loadTheme()
```

本文的 token 用于在已有组件内扩展样式或写自定义业务样式，禁止用来手搓已有组件的等价外观：白底 + 描边 + 圆角 + 内边距的页面区块、面板、统计卡片容器用 `@veltra/desktop` 的 `UCard`（`UCardHeader` / `UCardContent` / `UCardAction`），文本排版用 `UText`，加载遮罩用 `vLoading`。手拼这些样式会漏掉 `loadTheme()` 的深浅色跟随，并在各页面重复。

```scss
// 组件 / 指令样式优先用 SCSS 函数（见 guide/scss.md）
@use 'pkg:@veltra/styles/functions' as fn;

// 自定义业务区块的样式；底色 / 描边 / 圆角直接用组件 token 而非这里手拼
.brand-block {
  color: fn.use-var(text-color, title); // var(--u-text-color-title)
  background: fn.use-var(bg-color, top); // var(--u-bg-color-top)
  border-bottom: fn.use-var(border); // var(--u-border-color) var(--u-border-width) var(--u-border-style)
  box-shadow: 0 0 0 1px fn.color-a(color, 16, primary); // rgba(var(--u-color-primary-rgb), 0.16)
}
```

```css
/* 普通 CSS 直接写 var() 与 rgba(var(--u-*-rgb), opacity) */
.overlay {
  box-shadow: var(--u-shadow-lg);
  background: rgba(var(--u-color-primary-rgb), 0.12);
}
```

## API 签名

### 命名与生成规则

- `Theme` 对象路径转 kebab-case、加 `--u-` 前缀，即变量名：`'text-color'.title` → `--u-text-color-title`，`form-component-height.small` → `--u-form-component-height-small`。
- SCSS 函数映射：`fn.use-var(text-color, title)` → `var(--u-text-color-title)`；`fn.component-var(button, height, 32px)` → `var(--u-button-height, 32px)`；`fn.color-a(color, 16, primary)` → `rgba(var(--u-color-primary-rgb), 0.16)`；`fn.alpha(color-primary, 0.16)` → `rgba(var(--u-color-primary-rgb), 0.16)`。
- 数字（含数字字符串）写入时自动补 `px`；其余字符串原样写入。值为 `''` / `null` / `undefined` 的字段不产出声明，`0` 保留。
- `breakpoint`、`bg.filter.{blur,saturate}`、`bg.surfaceAlpha.{middle,top}`、`shadow.{x,y,blur,spread}` 不直接逐项平铺为独立 CSS 变量：`bg.filter` 合成为 `--u-bg-filter`，`bg.surfaceAlpha` 控制毛玻璃开启时 `--u-bg-surface-{top,middle}` 的不透明度，`shadow.{x,y,blur,spread}` 合成为 `--u-shadow`。
- 透明色不再预生成 `-a-*`、`-light-*` / `-dark-*` 或 `-alpha` 衍生变量，统一基于 15 个 `--u-*-rgb` 三元组与 `rgba()` 组合（Chrome 102+ 兼容，支持任意透明度）。
- 非可解析颜色值（如 `transparent`、`var(--u-*)`）不生成对应 `-rgb` 三元组，绝不产出 `NaN` 声明；`#RGB` / `#RGBA` / `#RRGGBB` / `#RRGGBBAA` / `rgb()` / `rgba()` 均可解析。

## 参数说明

以下组名即 `Theme` 配置组（`styles/theme.md` 有完整类型）；`{type}` 指语义色枚举，`{size}` 指 `small` / `default` / `large`。

### 语义色与派生语义 token

| 变量                                       | 说明                                                                                                 |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `--u-color-{type}`                         | 7 个语义色：`primary` `success` `warning` `danger` `info` `disabled` `default`                       |
| `--u-color-on-primary`                     | 主色前景优先取 `theme.color.onPrimary`，否则按对比度选色，无法解析时用 `var(--u-text-color-white)`   |
| `--u-color-primary-text`                   | 深色表面上的可读主色文字；`light` 系列为 `var(--u-color-primary)`，`dark` 系列自动与 `#fff` 混亮 30% |
| `--u-alpha-subtle`                         | 语义浅底透明叠层比例；`light` 为 `0.1`，`dark` 为 `0.16`                                             |
| `--u-focus-ring` / `--u-focus-ring-danger` | 统一焦点光晕（`light` 28% / `dark` 35% 透明叠层：`0 0 0 3px rgba(var(--u-color-*-rgb), ...)`）       |

### RGB 三元组（共 15 个）

由 `UITheme` 自动从对应色值解析为 `r, g, b` 三元组，配合 `rgba(var(--u-*-rgb), <opacity>)` 或 `fn.color-a()` / `fn.alpha()` 使用：

| 类别     | 变量名                                                                                  |
| -------- | --------------------------------------------------------------------------------------- |
| 语义色   | `--u-color-primary-rgb` / `-success-rgb` / `-warning-rgb` / `-danger-rgb` / `-info-rgb` |
| 文字色   | `--u-text-color-title-rgb` / `-main-rgb` / `-second-rgb` / `-assist-rgb` / `-white-rgb` |
| 背景色   | `--u-bg-color-top-rgb` / `-bottom-rgb` / `-black-rgb`                                   |
| 边框阴影 | `--u-border-color-rgb`、`--u-shadow-color-rgb`                                          |

### 背景组

| 变量                                                             | 说明                                                                                                                                                 |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--u-bg-color-bottom` / `-middle` / `-top` / `-hover` / `-black` | 五层背景：页底、卡面、浮面、悬停、纯黑                                                                                                               |
| `--u-bg-color-selected`                                          | 中性选中底色（如表格勾选行，不随 primary 变动；light `#ebf2fc`，dark `#262f3d`）                                                                     |
| `--u-bg-color-row-stripe`                                        | 数据行斑马纹不透明实底（基于 `bg.color.top` 沿 `hover` 方向柔和限幅派生，兼容固定列不透字）                                                          |
| `--u-bg-color-row-hover`                                         | 数据行悬停不透明实底（基于 `bg.color.top` 沿 `hover` 方向柔和限幅派生，层次介于斑马纹与当前行之间）                                                  |
| `--u-bg-color-option-hover`                                      | 列表/下拉选项悬停背景（light `--u-bg-color-hover`，dark `rgba(var(--u-text-color-title-rgb), 0.16)`）                                                |
| `--u-bg-color-option-selected`                                   | 列表/下拉选项选中背景（light `rgba(var(--u-color-primary-rgb), 0.16)`，dark `0.22`）                                                                 |
| `--u-bg-filter`                                                  | `bg.filter.blur + ' ' + saturate` 合成；全局 `glass` 关闭或 `blur` 为 `'none'` 时为 `'none'`                                                         |
| `--u-bg-surface-top` / `--u-bg-surface-middle`                   | 毛玻璃状态派生表面底色：开启时按 `bg.surfaceAlpha.*`（默认浅色 90/86、深色 85/82）将 `bg.color.*` 转为半透明 `rgba()`；关闭回落实底 `--u-bg-color-*` |

### 文字色组

`--u-text-color-title` / `-main` / `-placeholder` / `-second` / `-assist` / `-disabled` / `-white`。

### 边框组

| 变量                                          | 说明                                                                            |
| --------------------------------------------- | ------------------------------------------------------------------------------- |
| `--u-border-color` / `--u-border-muted-color` | 结构性边框色 / 弱化边框色（表单控件描边）                                       |
| `--u-border-width` / `--u-border-style`       | 宽度（数字补 px）、样式                                                         |
| `--u-border`                                  | 简写：`var(--u-border-color) var(--u-border-width) var(--u-border-style)`       |
| `--u-border-muted`                            | 简写：`var(--u-border-muted-color) var(--u-border-width) var(--u-border-style)` |

### 阴影组

| 变量                | 说明                                                          |
| ------------------- | ------------------------------------------------------------- |
| `--u-shadow-color`  | 阴影色                                                        |
| `--u-shadow`        | 简写：`<x>px <y>px <blur>px <spread>px var(--u-shadow-color)` |
| `--u-shadow-sm`     | 低层级阴影（卡片等贴面元素），完整 box-shadow                 |
| `--u-shadow-lg`     | 高层级阴影（弹窗、下拉等浮层），完整 box-shadow               |
| `--u-shadow-emboss` | 浮雕阴影；非浮雕主题为 `none`                                 |

### 尺寸组（数字写入时补 px）

| 变量                                                      | 默认（lightTheme）               |
| --------------------------------------------------------- | -------------------------------- |
| `--u-radius-small` / `-default` / `-large`                | 6 / 8 / 12px                     |
| `--u-form-component-height-small` / `-default` / `-large` | 24 / 32 / 40px                   |
| `--u-gap-small` / `-default` / `-large`                   | 6 / 8 / 12px                     |
| `--u-font-family`                                         | system-ui 字体栈                 |
| `--u-font-family-display`                                 | 未声明时回落到 `--u-font-family` |
| `--u-font-family-label`                                   | 未声明时回落到 `--u-font-family` |
| `--u-font-weight-title` / `--u-font-weight-body`          | 组件回落到 `600` / `400`         |
| `--u-font-size-title-{size}`                              | 14 / 16 / 18px                   |
| `--u-font-size-main-{size}`                               | 12 / 14 / 16px                   |
| `--u-font-size-assist-{size}`                             | 11 / 12 / 13px                   |

### 动效组

`--u-transition-fast` / `-normal` / `-slow` / `-ease` / `-ease-out`（默认 `0.15s` / `0.25s` / `0.35s` / 两条 cubic-bezier）。注意 `Theme.transition.easeOut` 写入后是 `-ease-out`（kebab-case）。

### 组件级覆盖变量（按需注入，不预置默认值到 `html`）

各组件通过 `fn.component-var(comp, prop, fallback)` 消费以下变量。`theme.<comp>.<prop>` 显式配置优先。实心按钮没有指定文字色或悬停叠层时，主题会按需生成 `-text-color` 和 `-hover-overlay`。

| 组                | 可覆盖变量模式                                                                                                                                                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| table             | `--u-table-border-color`、`--u-table-header-bg` / `-color`、`--u-table-stripe-bg` / `-color`、`--u-table-hover-bg` / `-color`、`--u-table-current-bg` / `-color`、`--u-table-checked-bg` / `-color`                                         |
| button            | `--u-button-default-bg` / `-border` / `-color` / `-hover-bg` / `-hover-border`；`--u-button-{type}-plain-bg` / `-text-color` / `-border` / `-hover-bg` / `-hover-color` / `-hover-overlay`（`{type}`：primary success warning danger info） |
| tag               | `--u-tag-{type}-bg` / `-color` / `-border` / `-dark-bg` / `-dark-color` × 5 语义色；尺寸 `--u-tag-small` / `-default` / `-large`（默认 20 / 24 / 28px）                                                                                     |
| select            | `--u-select-option-hover-bg` / `-hover-color` / `-selected-bg` / `-selected-color`                                                                                                                                                          |
| auto-complete     | `--u-auto-complete-option-hover-bg` / `-hover-color` / `-selected-bg` / `-selected-color`                                                                                                                                                   |
| contextmenu       | `--u-contextmenu-item-hover-bg` / `-hover-color`；`--u-contextmenu-item-height-small` / `-default` / `-large`（默认 24 / 28 / 32px）                                                                                                        |
| tree              | `--u-tree-node-selected-bg` / `-selected-color`                                                                                                                                                                                             |
| cascade           | `--u-cascade-node-active-bg` / `-active-color`                                                                                                                                                                                              |
| tabs              | `--u-tabs-bar-bg`、`--u-tabs-active-bg`                                                                                                                                                                                                     |
| paginator         | `--u-paginator-btn-hover-bg` / `-hover-color` / `-active-bg` / `-active-color`                                                                                                                                                              |
| expression-editor | `--u-expression-editor-chip-bg` / `-color`                                                                                                                                                                                                  |
| card              | `--u-card-padding-small` / `-default` / `-large`（未声明时回落 `--u-gap-*`：6 / 8 / 12px）、`--u-card-radius`；根节点另暴露 `--u-card-padding`（内边距）与 `--u-card-gap`（区块间距）供覆写                                                 |
| switch            | `--u-switch-height-small` / `-default` / `-large`（默认 18 / 20 / 24px）                                                                                                                                                                    |
| breadcrumb        | `--u-breadcrumb-small` / `-default` / `-large`（默认 20 / 22 / 24px）                                                                                                                                                                       |
| steps             | `--u-steps-finished-color`、`--u-steps-{type}-finished-bg`                                                                                                                                                                                  |
| radio / checkbox  | `--u-radio-border`、`--u-checkbox-border`、`--u-checkbox-color`                                                                                                                                                                             |
| batch-edit / kbd  | `--u-batch-edit-form-header-bg`、`--u-kbd-inset-shadow` / `-border-shadow` / `-drop-shadow`                                                                                                                                                 |
| drawer            | `--u-drawer-size`（默认 320px）                                                                                                                                                                                                             |

### nav 组（nav / dual-nav / group-nav 专用）

尺寸与资源类由组件 `fn.component-var` 提供默认值，主题显式配置时可覆盖：`--u-nav-height-small` / `-default` / `-large`（32 / 36 / 40px）、`--u-nav-rail-width` / `--u-nav-rail-labeled-width`（56 / 72px）、`--u-nav-bg-image`（`none`）。

**外观类**随「主题系列 × `nav.variant`」注入 `html`（`variant` 默认 `'dark'`），共 11 个：`--u-nav-bg-color`、`--u-nav-bg-surface`（毛玻璃开启时自动将 `--u-nav-bg-color` 转为半透明 `rgba()`，关闭时回落 `var(--u-nav-bg-color)`）、`--u-nav-color`、`--u-nav-hover-bg`、`--u-nav-hover-color`、`--u-nav-active-bg`、`--u-nav-active-color`、`--u-nav-strong-color`、`--u-nav-second-color`、`--u-nav-sub-border-color`、`--u-nav-rail-bg`。同时在 `html[data-theme="<series>"] [data-nav-variant="dark|light"]` 下注入当前主题系列的 2 组容器级变体。

**表面装饰类（应用壳专用，`--u-nav-surface-*`）**：`html` 上精简注入 2 个核心变量（`--u-nav-surface-overlay`、`--u-nav-surface-hairline`）；其余装饰变量（`chip-bg`、`chip-border`、`chip-hover-bg`、`mark-ring`、`active-gradient`、`active-ring`、`accent`、`scrollbar`、`scrollbar-hover`）可通过 `navSurfaceTokens(series, variant)` 在 JS 侧按需获取。

`html[data-nav-surface='dark'|'light']` 同步当前主题默认变体的实际底色色调（`navSurfaceTone(series, variant)`：深色系列的任何变体都是深底）。

## 典型示例

### 组件 SCSS 消费 token

```scss
@use 'pkg:@veltra/styles/mixins' as m;
@use 'pkg:@veltra/styles/functions' as fn;

@include m.b(pay-card) {
  background: fn.use-var(bg-color, top);
  border-radius: fn.use-var(radius, default);
  box-shadow: fn.use-var(shadow, sm);
  transition: background fn.use-var(transition, normal) fn.use-var(transition, ease);

  @include m.e(title) {
    color: fn.use-var(text-color, title);
  }

  @include m.is(active) {
    // 半透明主色使用 RGB 三元组叠层，兼容 Chrome 102+ 且不依赖 color-mix()
    background: fn.color-a(color, 8, primary);
  }
}
```

### CSS 与 TS 内联引用

```css
/* 业务全局样式直接写 var() 与 rgba(var(--u-*-rgb), opacity)，前置是入口已 loadTheme */
.status-bar {
  color: var(--u-text-color-second);
  border-top: var(--u-border);
  background: rgba(var(--u-color-primary-rgb), 0.1);
}
```

```ts
// TS / 内联样式用 cssVar（来自 @veltra/styles/theme）
import { cssVar } from '@veltra/styles/theme'

el.style.setProperty('--progress-color', cssVar('color-primary')) // var(--u-color-primary)
```

### 应用层覆盖组件级 token

```ts
// 方式一：主题扩展键（按需注入 html，推荐）
import { darkTheme, loadTheme } from '@veltra/styles/theme'

loadTheme(darkTheme.new({ nav: { 'bg-color': '#101418' }, table: { 'checked-bg': '#334155' } }))
```

```css
/* 方式二：普通 CSS 在 loadTheme 之后覆盖 */
:root {
  --u-card-radius: 16px;
}
```

## 注意事项

> [!WARNING]
>
> - 本库 token 前缀是 `--u-`，不是 Element Plus 的 `--el-`、Ant Design 的 `--ant-`；从其他组件库迁移时禁止直接套用其变量名。
> - 变量名按主题对象路径生成，**没有** `primary` / `secondary` / `border-radius` 这类后缀写法：文字色是 `--u-text-color-title` / `-main` / `-placeholder` / `-second` / `-assist` / `-disabled` / `-white`，圆角是 `--u-radius-small` / `-default` / `-large`。
> - 页面区块、面板、统计卡片这类容器用 `@veltra/desktop` 的 `UCard`，不要用本页 token 手拼等价卡面。
> - 不调用 `loadTheme` 时 `--u-*` 为空、组件无颜色；任何引用 token 的样式都以入口加载主题为前提。
> - 透明叠层统一使用 `fn.color-a(...)`、`fn.alpha(...)` 或 `rgba(var(--u-*-rgb), <opacity>)`；旧的 `-a-*`、`-light-*` / `-dark-*` 与 `-alpha` 变量已移除，禁止在业务代码中继续引用。
> - 暗色切换通过 `series: 'dark'` 主题完成，单组件局部明暗微调可使用 `@include m.dark` + `fn.component-var(...)`，禁止手写裸 `[data-theme]` 分支。
> - 断点 mixin（`m.xs` / `m.sm` / `m.md` / `m.lg` / `m.xl`）使用 `_vars.scss` 中的 `$breakpoints` 编译期 map（CSS 变量不能用于 `@media` 条件）。
