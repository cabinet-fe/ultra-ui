# AGENTS.md — @veltra/styles

共享 SCSS（BEM mixins、vars、functions）与主题系统（`@veltra/styles/theme`）。

## 目录结构

```
src/
├── _mixins.scss          # BEM、暗色、布局等 mixins
├── _vars.scss            # 命名空间、分隔符等 SCSS 变量
├── _functions.scss       # use-var、component-var、color-a 等
├── animations/           # 全局动画工具类与关键帧（@veltra/styles/animations，如 u-shine 文字扫光、border-beam 流光）
├── normalize/            # 规范化样式（@veltra/styles/normalize）
├── transitions/          # Vue 过渡预设（fade、slide、zoom-in、spring）
└── theme/                # 主题 TS（presets、load-theme、ui-theme）
    ├── index.ts
    ├── load-theme.ts
    ├── ui-theme.ts
    ├── catalog.ts        # themePresets 展示清单，编辑器、playground 和设计文档共用
    ├── contrast.ts       # 实心按钮前景与悬停对比度
    ├── font-loaders.ts   # 按字族生成的动态导入索引
    └── presets/          # 每个文件一套主题，index.ts 由 design:gen 生成
```

## 导出子路径

| 子路径                       | 用途                                                                      |
| ---------------------------- | ------------------------------------------------------------------------- |
| `@veltra/styles/normalize`   | 规范化 CSS                                                                |
| `@veltra/styles/transitions` | 全部过渡样式                                                              |
| `@veltra/styles/animations`  | 全部动画工具类                                                            |
| `@veltra/styles/theme`       | 主题 preset 与 `loadTheme`                                                |
| `@veltra/styles/fonts/*.css` | 主题按需加载的本地字体 CSS（随 `dist/fonts/` 发布）                       |
| `@veltra/styles/*`           | SCSS partial（sass export）/ 单个样式                                     |
| `@veltra/styles/*.css`       | 单个过渡/动画样式（`.css` → dist 产物，`veltra-dev`/`sass` → `.scss` 源） |

动画工具类为全局类，按需引入单个文件（如 `import '@veltra/styles/animations/shine.css'`，dev 条件自动解析到 `shine.scss` 源）：

- `u-shine`：文字扫光（background-clip: text，`--u-shine-duration` 可覆盖时长，默认 3.2s，含 prefers-reduced-motion 降级）
- `border-beam`：无可见类名，只注册 `@property --u-beam-angle` / `--u-beam-arc` 与 `@keyframes u-border-beam`（hover 时扫一圈后收拢成静态底环），配合 `mixins.border-beam` 使用（`UCard` 的 `hoverBeam` 已自动引入）

> 导入过渡/动画一律写 `.css` 后缀：dist 产物保留该说明符，消费方 bundler 直接吃 CSS，无需安装 `sass`；写 `.scss` 会让打包产物要求下游具备 sass 预处理器。

## Sass 用法

组件/指令样式中：

```scss
@use 'pkg:@veltra/styles/mixins' as m;
@use 'pkg:@veltra/styles/vars';
@use 'pkg:@veltra/styles/functions' as fn;
```

构建与 playground 需在 Vite/sass 中配置 `NodePackageImporter`（入口目录为 monorepo 根）。

## 主题

`@veltra/styles/theme` 运行时依赖 `@veltra/compositions` 的 `useConfig`。**compositions 不得 re-export theme**，避免与 styles 循环依赖。

主题精简注入体系（`html` 注入控制在 110 个全局变量以内；新增字体与组件圆角 token 会占用少量名额）：

- **RGB 三元组 + `rgba()` 透明叠层**：核心 15 色输出 `--u-*-rgb` 三元组（不再预生成 `-a-*`、`-light/-dark-*`、`-alpha` 与 `component-css-vars` 默认值到 `html`）；语义派生补齐 `--u-bg-color-selected`、`--u-bg-color-row-stripe`、`--u-bg-color-row-hover`、`--u-bg-color-option-hover`、`--u-bg-color-option-selected`、`--u-alpha-subtle`、`--u-color-on-primary`、`--u-color-primary-text`。SCSS 使用 `fn.color-a($basename, $alpha, $nodes...)`（兼容百分比/小数/CSS 变量）或 `fn.alpha($token, $opacity)` 编译为 `rgba(var(--u-*-rgb), <opacity>)`（Chrome 102+）。
- **按需组件覆写**：组件默认值由各自 `style.scss` 的 `fn.component-var(comp, prop, fallback)`（配合局部 `@include m.dark`）承担，显式组件键由 `renderBase()` 写入 `html`。实心按钮对比度不足时还会按需补充文字色或悬停叠层，显式设置优先。`component-css-vars.ts` 仅保留 Nav 侧栏外观映射表；`UTheme` 编辑器默认回显维护在 `schema.ts`。
- **侧栏导航**：外观（`nav.variant`：`dark` / `light`，默认 `dark`）支持顶层键与 `nav.variants[variant]` 局部覆盖；`UITheme.render()` 仅注入当前主题 `series` 对应的 2 组容器级规则 `html[data-theme] [data-nav-variant]`、`html[data-nav-surface]` 以及核心表面变量 `--u-nav-surface-overlay` / `--u-nav-surface-hairline`（完整 11 项表面装饰可通过 `navSurfaceTokens()` 工具获取）。新 API：`withNavVariant()`、`navSidebarColors()`、`navSurfaceTone()`、`navSurfaceTokens()`、`parseColorToRgb()`、`colorToRgbString()`。
- **`loadTheme(theme, options = true)`**：支持传入 `boolean`（控制涟漪过渡）或 `{ transition?: boolean; glass?: boolean }`；`transition` 默认 `true`，切换主题时通过 View Transitions API 从视口中心播放圆形涟漪过渡（在 SSR、`currentTheme` 尚未初始化、缺少 `startViewTransition`、页面隐藏或 `prefers-reduced-motion: reduce` 时自动降级为同步切换）；`glass` 为全局毛玻璃总开关，首次默认 `true`，后续省略时沿用当前状态（并导出只读响应式状态 `glassEnabled`）。全部预设都带毛玻璃滤镜：除 `frostedAcrylicTheme` 使用 `blur(18px) saturate(160%)` 外，其余预设统一为 `blur(12px) saturate(150%)`，保持与旧默认一致的开销。
- **新增预设**时，在 `presets/<slug>.ts` 导出 `<camelCase>Theme`，在 `catalog.ts` 登记中文名和定位。运行 `bun run design:gen` 生成入口与 `agent-docs/design.md`，用 `bun run design:check` 校验。
- **按需字体**由 `UITheme.render()` 读取正文、展示、标签三个字体栈，按字族加载本地 CSS。自定义 `loadFonts` 会接管加载。新增字体在 `scripts/fetch-theme-fonts.ts` 的 `FONTS` 登记后运行 `bun run fonts:gen <slug>`，一起提交字体、许可与生成的 `font-loaders.ts`。`bun run fonts:gen --check` 可离线校验。

## 依赖

- **peer**：`@cat-kit/core`、`@veltra/compositions`、`@veltra/utils`、`vue`
- **被依赖**：`@veltra/directives`、`@veltra/desktop`、`@veltra/mobile`、`@veltra/ai`、`@veltra/sheet`、`playground`

## sideEffects

`package.json` 中声明：

- `**/*.css`、`**/*.scss`：样式文件本体（含按需 `import '@veltra/styles/transitions/fade.css'`，其 `veltra-dev`/`sass` 条件指向 `src/transitions/fade.scss`）
- `src|dist` 下 `animations/index`、`normalize/index`、`transitions/index`：仅副作用的聚合入口（内部 `import` 对应 CSS）

`theme` 子路径为可 tree-shake 的 TS，不列入 sideEffects。

## 验证

```bash
bun run lint
vp test -F @veltra/styles
vp pack -F @veltra/styles
```
