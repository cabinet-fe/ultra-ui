# AGENTS.md — @veltra/desktop

桌面端 UI 组件库主包，`src/components/` 下 94 个组件目录，导出 80+ 个 `U*` 组件。

## 结构

```
src/
├── components/<name>/   # <name>.vue + index.ts + style.scss + style.ts（可选 use-*.ts / di.ts）
├── composables/         # 内部组合式函数，不从包入口导出
├── types/<name>.ts      # Props / Emits / Exposed
├── install.ts           # UltraUI 全局注册
└── index.ts
```

```vue
<script setup lang="ts">
import { bem } from '@veltra/utils'
import type { XxxProps } from '@veltra/desktop/types'

defineOptions({ name: 'UXxx' })
const props = defineProps<XxxProps>()
const cls = bem('xxx')
</script>
```

类型约定：`<Name>Props` / `<Name>Emits`；内部 Exposed 加 `_` 前缀，导出的 `<Name>Exposed` 经 `DeconstructValue` 处理。

## 新增组件

1. `components/<name>/`：`*.vue`、`index.ts`、`style.scss`、`style.ts`。一级 `*.vue` 首部 `import './style'`（`bun run style:check` 校验）。
2. `types/<name>.ts`，并在 `types/index.ts`、`components/index.ts` 导出。
3. `playground/src/desktop/<name>/index.vue` 演示页 + `nav-config.ts` 登记。

## 样式硬约束

`style.scss` 用 `@use 'pkg:@veltra/styles/functions' as fn` 取 token。**不写硬编码颜色/阴影**；通用暗色走语义 token，单组件局部明暗 fallback 用 `@include m.dark` + `fn.component-var(...)`，**禁止手写裸 `[data-theme]` 分支**。

- 阴影分级：`fn.use-var(shadow, sm)` 贴面（卡片）、`fn.use-var(shadow)` 基础、`fn.use-var(shadow, lg)` 浮层（弹窗/下拉/通知）。
- 过渡：`fn.use-var(transition, fast|normal|slow)` + `fn.use-var(transition, ease|ease-out)`。
- 透明度色：`fn.color-a(color, 16, primary)` 或 `fn.alpha(color-primary, 0.16)`，编译为 `rgba(var(--u-*-rgb), <opacity>)`。
- **焦点指示**：可交互元素统一 `:focus-visible { box-shadow: fn.use-var(focus-ring) }`。checkbox / radio / switch 用「原生 input 视觉隐藏但可聚焦 + 兄弟选择器 ring」；输入形态外壳用 JS 驱动的 `.is-focus`（`border-color: primary` + focus-ring）；不可聚焦的下拉壳（multi-select、multi-tree-select、cascade 多选、date-range-picker）由下拉可见状态驱动 `.is-focus`。
- **错误态**：form-item / table-editor 的 `.is-error` 作用域内描边与光晕一并转 `color, danger`（光晕用 `--u-focus-ring-danger`），并**显式声明 `:hover` 描边**——控件自身悬浮描边与错误态描边同权重，只靠源序分胜负。
- **`fn.use-var` 必须带尺寸后缀**：主题只输出 `--u-*-{small,default,large}`，`fn.use-var(gap)` 编译成不存在的 `var(--u-gap)` 且无回退；`styles/tokens.test.ts` 校验全仓。

## 依赖注入

table、nav、grid、tree、dialog 等复杂组件用 `di.ts` 定义 `InjectionKey`，父子 `provide` / `inject`。

## UContextmenu

函数式 API：`contextmenu.pop({ mousePosition, menus, width? })`（从 `@veltra/desktop` 主入口导入）。`ContextmenuItem` 除 `label?` / `icon?` / `children?` / `callback?` / `disabled?` 外还有：

- `divider?: boolean` — 渲染分割线（忽略其余字段）
- `render?: Component` — 自定义内容（替代 label；点击 `@click.stop`，不冒泡到关闭流程）
- `keepOpen?: boolean` — 点击本项不关闭菜单（供内嵌交互组件）

内嵌组件可 `inject(ContextmenuRootDIKey)`（已导出）调 `onItemClickEnd()` 主动关闭，确认 / Esc 场景常用。

## 打包与依赖

导出子路径：`@veltra/desktop`（组件 + 类型）、`/install`（全局注册）、`/style`（全量样式）、`/types`（Props / Emits / Exposed 聚合）、`/*`（深度）。peer 见 `package.json`。

- **SFC 声明走 `tsrs` + `@vue/content-mapper` 通道**：`pack.dts` 显式设为 `tsrs`（`runExternalCode: true`）配合 `tsconfig.json` 的 `contentMappers`（显式写 `extensions: [".vue"]` 兼容当前 `tsdown`；`@vue/content-mapper` v4 已移除 `skipTemplateCodegen`）；`vite.config.ts` 通过 `scripts/sfc-ts-resolver.ts` 适配 `@vue/compiler-sfc`（无需 `@typescript/typescript6`）。细节同 `packages/mobile/AGENTS.md` 的「打包」节。
- **SFC 里引用跨包类型要写模块本身**：`import type { ColorType } from '../../types'`（barrel 转发 utils）会让声明产物落成 `index_d_exports.ColorType`，宿主 `skipLibCheck: false` 报 `TS2694`。直接写 `from '@veltra/utils'`。
- **`exports` 的深路径用「带扩展名的 `./*` + `./*.js`」两条通配**（`types` 指向 `./dist/*.d.ts`、`import` 指向 `./dist/*.js`）；原先无扩展名的 `types: "./dist/*"` 让 `tsc` 报 `TS2882`/`TS2307`、Node ESM 报 `ERR_MODULE_NOT_FOUND`。`./types` 是显式条目（目录/index 型，通配表达不了）。细节同 `packages/mobile/AGENTS.md` 的「打包」节。

- **`infinitable` 是可选 peer**：仅 `file-viewer` 的 Excel/CSV 预览用，经动态 `import('infinitable/sheet')` 与 `/sheet/io` 保持分包；未安装时 `sheet-previewer` 降级显示空态。
- **`pdfjs-dist` 必须写精确版本**（不带 `^`/`~`），仅 `file-viewer` PDF 预览使用：
  - 主线程经 `neverBundle` 外置，由消费方 bundler 接管。
  - Chrome 103 兼容靠自维护 `previewers/pdf-polyfill.ts`（纯副作用 shim，有单测）。
  - worker 侧 `previewers/pdf-worker-wrapper.ts` 首条 import polyfill，再内联 `pdfjs-dist/build/pdf.worker.mjs`；第二份 pack 配置打成单一产物 `dist/components/file-viewer/previewers/pdf-worker-wrapper.js`，`pdf-previewer.vue` 用 `new Worker(new URL(...))` 相对路径加载，随 dist 分发、**不依赖 CDN**（企业离线环境不可达）。
  - `cmaps/` / `standard_fonts/` / `wasm/` 由 `copy-pdfjs-assets` 插件在构建期拷到产物同级。使用方经 `pdfResourceUrl` 指向该目录（需与 dist 同源）即可启用中文 CMap、标准字体与 ICC 色彩空间。
  - `jbig2.wasm` / `openjpeg.wasm` 由 `inlinePdfjsWasm` 插件编为内联 base64 的懒加载 JS chunk（`dist/.../pdf-wasm-*.js`），经默认的 `BuiltinPdfBinaryDataFactory` 按需提供，未配置 `pdfResourceUrl` 也能渲染 JBIG2 / CCITT Fax / JPEG2000 图像；chunk 首条 import 为 `pdf-polyfill`。源码态（veltra-dev / playground）走 `?url` + `fetch`。
- **`@veltra/ofd-core` 打包进产物**：仅 OFD 预览用，`private` 不发版，声明在 `devDependencies`（`workspace:*`）+ `pack.deps.alwaysBundle`，下游无需安装；产物落在 `dist/ofd-core/**`，由 `ofd-previewer.vue.js` 相对路径引用，禁止当垃圾清理。
- **`@veltra/ui-shared` 打包进产物**：与 mobile 共用的组件内部逻辑，`private` 不发版，声明在 `devDependencies`（`workspace:*`）+ `pack.deps.alwaysBundle`，下游无需安装；产物落在 `dist/ui-shared/**`，由组件相对路径引用，禁止当垃圾清理。
- **`@codemirror/*` 作为外部依赖**：版本统一在根 `catalog` 锁精确版本，`desktop` 声明在 `dependencies`（`catalog:`）并经 `neverBundle` 外置，避免 `unbundle` 内联出 `dist/node_modules/` 产物，也防止范围版本导致版本不对齐。
- **升级 codemirror 必须整族一起升**：各包互相 `^6.x`，只要有一包抬高了对 `@codemirror/state` 等核心包的下限而 catalog 里还是旧版，就会出现两份实例（`catalog` 不改写第三方声明）。此时正确做法是升核心包，**不要用 `overrides` 压制**。
- **UCodeEditor 语言包按需加载**：`components/code-editor/lang-loaders.ts` 注册 `import()` loader，切 `lang` 时动态加载。
  - 官方语言包：根 `catalog` 加 `@codemirror/lang-xxx`（最新精确版）→ `desktop` `dependencies` 引用 `catalog:` → `types/code-editor.ts` 扩 `CodeEditorLang` → `lang-loaders.ts` 加 loader。
  - legacy-modes（bash / powershell）：`catalog` 加 `@codemirror/legacy-modes`（最新精确版）→ `desktop` `dependencies` 引用 `catalog:` → `langs/<name>/` 用 `StreamLanguage.define` 包装 → 同上两步注册。
  - 自定义语言：放 `components/code-editor/langs/<name>/`，只改 `CodeEditorLang` + `lang-loaders.ts`，无需改 `package.json` / `catalog`。

## 验证

```bash
bun run lint && bun run style:check
vp pack -F @veltra/desktop
cd playground && vp dev
```
