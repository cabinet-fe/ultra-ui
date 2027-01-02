# AGENTS.md — @veltra/mobile

移动端 UI 组件库（Vue 3，`um-` BEM 前缀，API 与 desktop 同名组件对齐、按 NutUI 移动惯例允许分叉）。

## 目录结构

```
src/
├── index.ts
├── styles/
│   └── _tokens.scss      # --um-* 密度 token 值表（编译期回退值的单一来源）
└── components/
    ├── <name>/
    │   ├── <name>.vue
    │   ├── index.ts      # export U<PascalName>
    │   ├── style.scss    # 组件样式（BEM，非 scoped）
    │   └── style.ts      # import './style.scss'
    └── _internal/        # 不对外导出的内部组件（bottom-sheet 等）
```

## 打包

- **SFC 声明走 `tsrs` + `@vue/content-mapper` 通道**：`pack.dts` 显式设为 `{ generator: 'tsrs', tsrs: { runExternalCode: true } }`（直接复用 `vite-plus` 内置 `tsrs`），配合 `tsconfig.json` 的 `contentMappers`（`@vue/content-mapper`，显式写 `extensions: [".vue"]` 兼容当前 `tsdown`；v4 已移除 `skipTemplateCodegen`）生成 SFC 声明。`vite.config.ts` 通过 `scripts/sfc-ts-resolver.ts` 给 `@vue/compiler-sfc` 提供最小跨包类型解析适配（TS 7.1 已移除 JS 版 `ts.sys` / `resolveModuleName`，无需再保留 `@typescript/typescript6`）。因 `tsconfig.json` 含 `contentMappers`，`vp lint` 需带 `TSRS_LINT_RUN_EXTERNAL_CODE=1`（根 `package.json` 的 `lint`、`.vite-hooks` / `staged` 与 `release.yml` 已配置）。
- **消费者可达的 `_internal` 模块必须在 `vite.config.ts` 的 `pack.entry` 显式登记**（现有 `_internal/overlay-container.ts`）：`unbundle` 模式下非 entry 模块只保留被包内组件引用的导出，未被引用的导出（如 `setOverlayContainer`）连同模块状态与 d.ts 会被摇掉，宿主深路径导入拿到 `undefined`，构建报 `IMPORT_IS_UNDEFINED`。参照 desktop 的 `file-viewer/previewers/pdf-worker-wrapper.ts`。
- **`exports` 的深路径用「带扩展名的 `./*` + `./*.js`」两条通配**：`./*` 的 `types` 写 `./dist/*.d.ts`、`import` 写 `./dist/*.js`。原先 `types: "./dist/*"` 是无扩展名目标，TS 不在 exports 目标里补全，`tsc`（`bundler` 与 `NodeNext`）报 `TS2882` / `TS2307`，Node ESM 报 `ERR_MODULE_NOT_FOUND`，只有打包器兜得住。`./*.js` 那条让已带 `.js` 的旧写法（如 `@veltra/directives/ripple/style.js`）继续命中同一目标。两条通配都只映射「同名文件」——`<dir>/<name>.js` 这类目录下的文件（如 `dist/components/button/button.js`）本来就不该由子路径 `@veltra/mobile/components/button` 承诺，新增这类对外 API 时照旧加显式条目。
- **新增消费者可达的深路径 API 时，除登记 entry 外还要在 `package.json` 的 `exports` 加显式子路径**（`types` 必须写带 `.d.ts` 全名的目标，`import` 写带 `.js` 的目标）：显式条目优先于通配，能覆盖「目录/index」这类通配表达不了的布局。
- **`@veltra/ui-shared` 打包进产物**：与 desktop 共用的组件内部逻辑，`private` 不发版，声明在 `devDependencies`（`workspace:*`）+ `pack.deps.alwaysBundle`，下游无需安装；产物落在 `dist/ui-shared/**`，由组件相对路径引用，禁止当垃圾清理。

## 长度单位约定（核心）

库输出**纯 CSS px**（设计基准 375 CSS px 视口），不引入 rem / vw / rpx，也不配 postcss 单位转换。宿主需要 viewport 适配时，在自己构建链加 postcss-px-to-viewport / postcss-mobile-forever（`viewportWidth: 375`），或直接覆盖 `--um-*` 变量调整密度。单位与值的取用规则：

- **密度值（字号 / 高度 / 间距 / 圆角 / 热区）一律经 `t.use-var()` 取 `--um-*` token**（`@use '../../styles/tokens' as t`），禁止裸写等值 px（同值不同源会让宿主覆盖失效）。无对应 token 时先在 `_tokens.scss` 加档，不临时硬编码。
- **观感值（颜色 / 阴影 / 过渡 / 焦点环）走 `--u-*`**（`fn.use-var(...)`），但**圆角除外**——圆角属密度：控件类走 `t.control-radius(small|default|large)`（4 / 6 / 8），弹层与浮层容器（dialog / drawer / bottom-sheet / message / card）走 `t.use-var('panel-radius')`（12）。mobile 包内**禁止引用桌面 `--u-radius`**，两张表刻意分开。
- 间距刻度 4px 基（`--um-spacing-*`：4 / 8 / 12 / 16 / 24）；1px 边框、2px 描边类小值可裸写。新值必须落在刻度上，不造 10 / 14 / 104 这类孤值。
- 胶囊圆角统一 `999px`（或“高度一半”公式），不用 100px / 9999px 等变体。
- 图标随字号：svg 一律 `1em`，不写死图标 px。
- 触控热区 ≥44×44 用 `t.use-var('touch-target')`；与脚本常量耦合的除外（time-picker 滚轮 `ITEM_HEIGHT`，见其 style.scss 注释）。
- 负 margin 外扩（清除 / 关闭钮热区补偿）写成 `calc(-1 * #{t.use-var('spacing-*')})`，不裸写 `-8px`。

## 字号档语义

| token                 | 值  | 用途                                                          |
| --------------------- | --- | ------------------------------------------------------------- |
| `font-size-main`      | 16  | 正文 / 输入类字号（不小于 16，iOS 聚焦防缩放）                |
| `font-size-secondary` | 14  | 辅助信息 / 标签                                               |
| `font-size-auxiliary` | 12  | 弱信息                                                        |
| `font-size-title`     | 18  | 底部弹层头部主标题、滚轮等大号主内容；日历面板内部标题用 main |

## 样式约定

- 同 desktop：不硬编码颜色 / 阴影，通用暗色走语义 token，局部明暗 fallback 允许 `@include m.dark` + `fn.component-var(...)`，禁止手写裸 `[data-theme]` 分支；焦点指示统一 `:focus-visible` + `focus-ring`。
- 触控反馈用 `:active`（移动端无 hover）。

## 新增组件

1. `components/<name>/`：`*.vue`、`index.ts`、`style.scss`、`style.ts`
2. `playground/src/mobile/<name>/index.vue` 演示页，`nav-config.ts` 登记
3. 一级 `*.vue` 的 script 首部写 `import './style'`（样式随组件按需加载；`bun run style:check` 校验）
4. 接收 `ComponentSize` 的非表单组件须经 `useFallbackProps` 读取 `size`，与全局 `useConfig` 联动（禁止硬编码回退 `'default'`）

## 验证

```bash
bun run lint && bun run test
cd playground && vp dev    # device-frame 内目检表单族圆角 / 弹层 / 胶囊形状
```
