# AGENTS.md — @veltra/desktop

桌面端 UI 组件库主包，70+ Vue 3 组件。

## 目录结构

```
src/
├── index.ts              # export * from './components' + types
├── install.ts            # UltraUI 全局注册（组件 + 指令 + 样式）
├── components/
│   ├── <name>/
│   │   ├── <name>.vue
│   │   ├── index.ts      # export U<PascalName>
│   │   ├── style.scss
│   │   ├── style.ts
│   │   ├── use-*.ts      # 可选
│   │   └── di.ts         # 可选 InjectionKey
│   └── index.ts
├── composables/          # 内部组合式函数（不从包入口导出）
└── types/
    ├── index.ts
    └── <name>.ts         # Props / Emits / Exposed
```

## 组件模式

```vue
<script setup lang="ts">
import { bem } from '@veltra/utils'
import type { XxxProps } from '@veltra/desktop/types'

defineOptions({ name: 'UXxx' })
const props = defineProps<XxxProps>()
const cls = bem('xxx')
</script>
```

## 类型约定

公开类型仍从 `src/types/<name>.ts` 导出，不放在组件目录。与 mobile 重叠的组件，公共 Base 在 `@veltra/ui-shared`，本文件 `extends` 或再导出；只在 desktop 存在的交互 Props 留在本文件：

- `<Name>Props`、`<Name>Emits`
- `_<Name>Exposed`（内部）、`<Name>Exposed`（`DeconstructValue` 导出）

## 新增组件

1. `components/<name>/`：`*.vue`、`index.ts`、`style.scss`、`style.ts`
2. `types/<name>.ts`，并在 `types/index.ts`、`components/index.ts` 导出
3. 一级 `*.vue` 的 script 首部写 `import './style'`（样式经 sideEffects 随组件按需加载；仓库根 `bun run style:check` 校验）
4. `playground/src/desktop/<name>/index.vue` 演示页（自动路由，需在 `nav-config.ts` 登记）

## 样式约定

组件 `style.scss` 通过 `@use 'pkg:@veltra/styles/functions' as fn` 引用 token，不写硬编码颜色/阴影（通用暗色由语义 token 切换，单组件局部明暗 fallback 允许使用 `@include m.dark` + `fn.component-var(...)`，禁止手写裸 `[data-theme]` 分支）：

- 阴影分级：`fn.use-var(shadow, sm)` 贴面（卡片）、`fn.use-var(shadow)` 基础、`fn.use-var(shadow, lg)` 浮层（弹窗/下拉/通知）。
- 过渡：`fn.use-var(transition, fast|normal|slow)`（时长）+ `fn.use-var(transition, ease|ease-out)`（缓动）。
- 焦点指示：可交互元素统一 `:focus-visible { box-shadow: fn.use-var(focus-ring) }`；checkbox/radio/switch 用"原生 input 视觉隐藏但可聚焦 + 兄弟选择器 ring"模式（见 checkbox）。输入形态外壳用 JS 驱动的 `.is-focus`：`border-color: primary` + `box-shadow: fn.use-var(focus-ring)`（见 input/textarea）；不可聚焦的下拉壳（multi-select、multi-tree-select、cascade 多选、date-range-picker）改由下拉可见状态驱动 `.is-focus`（见 multi-select）。
- 错误态：form-item / table-editor 的 `.is-error` 作用域内，外壳描边与光晕一并转 `color, danger`（光晕用 `--u-focus-ring-danger`），并显式声明 `:hover` 描边——控件自身的悬浮描边与错误态描边同权重，只靠源序分胜负（见 form-item / table-editor style.scss）。
- 透明度色：`fn.color-a(color, 16, primary)` 或 `fn.alpha(color-primary, 0.16)`，基于 `--u-*-rgb` 三元组编译为 `rgba(var(--u-*-rgb), <opacity>)`，无透明度档位白名单限制。

## 依赖注入

table、nav、grid、tree、dialog 等复杂组件用 `di.ts` 定义 `InjectionKey`，父子 `provide` / `inject`。

## UContextmenu（右键菜单）

- 函数式 API：`contextmenu.pop({ mousePosition, menus, width? })`（从 `@veltra/desktop` 主入口导入）。
- `ContextmenuItem` 字段：
  - `label?` / `icon?` / `children?` / `callback?` / `disabled?`（原有）
  - `divider?: boolean` — 渲染分割线（忽略其余字段）
  - `render?: Component` — 自定义内容（替代 label；点击 `@click.stop`，不冒泡到关闭流程）
  - `keepOpen?: boolean` — 点击本项不关闭菜单（供内嵌交互组件）
- 内嵌组件可 `inject(ContextmenuRootDIKey)`（已从 `@veltra/desktop` 导出）调用
  `onItemClickEnd()` 主动关闭；确认/Esc 场景常用。
- 组件测试：`components/contextmenu/__test__/contextmenu.test.ts`。

## 导出子路径

| 子路径                    | 用途               |
| ------------------------- | ------------------ |
| `@veltra/desktop`         | 组件 + 类型        |
| `@veltra/desktop/install` | `UltraUI` 全局注册 |
| `@veltra/desktop/style`   | 全量样式           |
| `@veltra/desktop/*`       | 深度子路径         |

## 依赖

- **dependencies**：Lexical、pdfjs-dist、`infinitable` 等运行时库
- **`infinitable`（dependencies，`^0.4.0`）**：`file-viewer` 的 Excel/CSV 预览经动态 `import('infinitable/sheet')` 与 `import('infinitable/sheet/io')` 按需加载（保持 sheet 层分包，不打进主产物），smart-table 亦直连主入口。
- **`pdfjs-dist` 精确版本号（不带 `^`/`~`）**：仅 `file-viewer` PDF 预览使用，Chrome 103 兼容靠仓库自维护 polyfill（`previewers/pdf-polyfill.ts`，纯副作用 shim 模块，有单测）。主线程经 `neverBundle` 外置、由消费方 bundler 接管；worker 侧为自有 `previewers/pdf-worker-wrapper.ts`（首条 import polyfill 保证先于 pdfjs worker 代码求值，再内联 `pdfjs-dist/build/pdf.worker.mjs`），经 `vp pack` 第二份 pack 配置打成单一 worker 产物 `dist/components/file-viewer/previewers/pdf-worker-wrapper.js`（worker 侧 `alwaysBundle` 内联 pdfjs-dist，polyfill / wrapper 以 treeshake `moduleSideEffects` 防被丢弃），`pdf-previewer.vue` 以 `new Worker(new URL('./pdf-worker-wrapper.js', import.meta.url))` 相对路径加载该产物，随 dist 本地分发、不依赖 CDN（企业离线环境不可达）。pdfjs 的 `cmaps/`、`standard_fonts/`、`wasm/` 资源目录由第二份 pack 配置的 `copy-pdfjs-assets` 插件在构建期拷贝到 `dist/components/file-viewer/previewers/` 同级随 dist 分发；使用方经 FileViewer 的 `pdfResourceUrl` 指向该目录（如 `./pdfjs-resources/`，需与 dist 同源部署）即可启用中文 CMap 与 JPEG2000 解码，未传时行为不变。
- **peer**：`@cat-kit/core`、`@cat-kit/fe`（`>=1.2.1`）、`@veltra/utils`、`@veltra/styles`、`@veltra/compositions`、`@veltra/directives`、`@veltra/icons`、`vue`
- **`@veltra/ofd-core` 打包进产物**：仅 `file-viewer` 的 OFD 预览需要。该包不对外发版（`private`），声明在 `devDependencies`（`workspace:*`）+ `pack.deps.alwaysBundle`，下游无需安装；预览器仍走动态 `import('@veltra/ofd-core')` 按需加载 chunk。
- **`@codemirror/*` 打包进产物**（版本统一在根 `catalog`，根与 desktop devDependencies 均写 `catalog:` + `pack.deps.alwaysBundle`；desktop 内声明用于源码级类型解析），下游无需安装 codemirror，从根本上避免多实例版本冲突。升级改根 `catalog` 一处即可。
- **版本冲突靠「保持全族同时最新」解决，不靠 `overrides`**：`@codemirror/*` 各包之间是互相 `^6.x` 的宽范围依赖，只要 catalog 里全部取 npm 最新版，解析结果自然每包只有一份（`bun pm ls` / lockfile 自查）。根 `overrides` 已移除：它只在「刻意让某个包落后于同族其他包」时才需要，而那种状态正是双实例的来源。**升级时整族一起升**，不要只升单个包——只要有一个包的新版本提高了对 `@codemirror/state` 等核心包的下限，而 catalog 里的核心包还是旧版，`catalog` 不会改写第三方声明，就会出现两份实例。这种越界场景 `catalog` 无能为力（实测 `catalog` 只约束自己声明 `catalog:` 的 spec），需要 `overrides`，但正确的做法是升级核心包而不是压制版本。
- **UCodeEditor 语言包按需加载**：`components/code-editor/lang-loaders.ts` 注册各语言的 `import()` loader，切换 `lang`（`v-model:lang` / `langs`）时动态加载；`alwaysBundle` 确保 chunk 仍内联进 dist。
  - 官方语言包：① 根 `catalog` 添加 `@codemirror/lang-xxx`（取该包 npm 最新版）② `types/code-editor.ts` 扩展 `CodeEditorLang` ③ `lang-loaders.ts` 添加一条 loader。
  - legacy-modes（如 bash / powershell）：① 根 `catalog` 添加 `@codemirror/legacy-modes`（精确版本）② `langs/<name>/` 用 `StreamLanguage.define` 包装对应 mode ③ `CodeEditorLang` + `lang-loaders.ts` 注册。
  - 自定义语言：放在 `components/code-editor/langs/<name>/`（如 SpEL 用 `StreamLanguage`），在 `CodeEditorLang` + `lang-loaders.ts` 注册即可，无需改 `package.json` / `catalog`。

## 验证

```bash
bun run lint
vp pack -F @veltra/desktop
cd playground && vp dev    # UI 与按需样式
bun run build                       # 全量拓扑
```
