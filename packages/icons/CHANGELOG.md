# @veltra/icons

## 1.5.5

### Patch Changes

- 70f26e3: 在根入口显式重导出 `normal` 集的 `FontColor`，解决 `normal` 与 `colorful` 同名导出冲突；彩色版请从 `@veltra/icons/colorful` 导入。

## 1.5.4

### Patch Changes

- abfe2b5: 新增印章图标 `Stamp`（`@veltra/icons/normal`，描边型，图形取自 lucide 的 `stamp`）。

## 1.5.3

### Patch Changes

- f64abb4: 修复组件声明文件此前未产出、以及子路径 `types` 无扩展名导致的宿主类型检查失败（与 `@veltra/mobile` 同批修复）。
  
  **组件声明文件缺失**：`vp pack` 的默认 `tsc` 生成器只 emit `.ts` 的声明，`.vue` SFC 一个都不产出。`dist/index.d.ts` 里的相对 import 悬空数：desktop 107/220、ai 18/44、sheet 1/4、icons 217/217。宿主 `skipLibCheck: false` 时 `import { UButton } from '@veltra/desktop'` 即报几十条：
  
  ```text
  node_modules/@veltra/desktop/dist/index.d.ts: error TS7016:
    Could not find a declaration file for module './components/button/button.js'
  ```
  
  现在 `pack.dts` 走 vue-tsc 通道（`vue: { vueCompilerOptions: { skipTemplateCodegen: true } }`），全部 SFC 声明产出，各包悬空数归零。`desktop` 另修一处类型转发：`progress.vue` 经 `types` barrel 拿 `ColorType` 会落成 `index_d_exports.ColorType`（该命名空间不含 utils 转发的类型），改为直接从 `@veltra/utils` 导入。
  
  **子路径 `types` 无扩展名**：`"./*"` 的 `types` 原本是无扩展名目标，TS 不在 exports 目标里补全（`tsc` 报 `TS2307`），Node ESM 也不补（`ERR_MODULE_NOT_FOUND`）。`import '@veltra/desktop/components/button/style'` 此前直接 `TS2882`。现在通配改为带扩展名的 `./*` + `./*.js` 两条；`desktop` 新增显式 `./types`、`utils` 新增显式 `./types` 与 `./shared`（都是「目录/index」型，通配表达不了，原本也解析不了）。
  
  **`@veltra/styles` 的 `.css` 子路径补类型条件**：`./*.css` 的 `types` 现指向 `dist/css.d.ts`，让组件声明产物里保留的 `import '@veltra/styles/transitions/fade.css'` 在 TS 6 的 `noUncheckedSideEffectImports` 下也能解析（否则 `skipLibCheck: false` 的宿主会沿用到 TS2882）。
  
  **`@veltra/ai` 的 `markstream-vue/index.css` 补 ambient 声明**：该依赖的 `exports["./index.css"]` 是纯 CSS 目标、没有 `types` 条件，`components/ai-bubble/style.ts` 的副作用 import 会原样留在声明产物里，宿主只要 `import { UAiChat } from '@veltra/ai'` 就报 TS2882（`2.8.1` 已有此问题）。现随包发布 `dist/css-shims.d.ts`（`declare module 'markstream-vue/index.css'`），由根 `dist/index.d.ts` 与 `dist/components/ai-bubble/style.d.ts` 经 `import './css-shims.js'` 引入；该模块为空且被 tree-shake，运行时产物与 CSS 加载方式均未改变。
  
  公开根导出与发布内容（`files`）不变；`@veltra/compositions` 的导出面未变化，故不在本次 changeset 内（`fixed` 组内会随组一并升版本）。

## 1.5.2

### Patch Changes

- 412e5ff: 修复 1.5.1 未包含 `dist` 构建产物、安装后无法解析任何子路径的问题。
  
  1.5.1 的 tarball 只有 `src`，缺少 `exports` 指向的 `dist`，导入任一入口都会失败：
  
  ```ts
  import { Search } from '@veltra/icons/normal'
  // error: Cannot find module '@veltra/icons/normal'
  ```
  
  `package.json` 补齐 `files: ["dist", "src"]`，发布产物与其它包一致，`@veltra/icons`、`@veltra/icons/normal`、`@veltra/icons/colorful` 三个子路径恢复可用。

## 1.5.1

### Patch Changes

- 5d195a4: 修复 `Move` 图标描边宽度与其他图标不一致的问题，统一为 `2`。

## 1.5.0

### Minor Changes

- c00bf59: 浮动图按 Excel 两点锚定定位并支持拖动；导入直接打开文件选择并调换导入/导出图标；重绘换行图标，新增彩色字体颜色图标。
- 9aa6c0c: 工具栏重构（图标化 / 分区 / 精简 / 导出合并）：

  - `@veltra/icons`：新增 sheet 工具栏缺口图标（bold/italic/underline/strikethrough/font-color/font-size/fill/border/merge-cells/unmerge-cells/wrap）
  - `@veltra/sheet`：内置工具重组为 history ｜ cell ｜ text ｜ edit ｜ file；全面图标 + UTip tooltip
  - 移除 structure/freeze 工具栏入口与 insert-cells-popup（行列插入删除/冻结改由右键菜单）
  - 导出合并为单 `export` 弹层（Excel / CSV）；playground 清理 demo 工具

## 1.4.0

## 1.3.10

## 1.3.9

## 1.3.8

## 1.3.7

## 1.3.6

## 1.3.5

## 1.3.4

## 1.3.3

## 1.3.2

## 1.3.1

## 1.3.0

## 1.2.34

### Patch Changes

- 24c7801: 新增菜单与 AI 相关 normal 图标（process、code、git-branch、key、terminal、token、build、checklist、role、agent、skill、sparkles、ai-chat、model、prompt、brain）

## 1.2.33

## 1.2.32

## 1.2.31

## 1.2.30

## 1.2.29

## 1.2.28

## 1.2.27

## 1.2.26

## 1.2.25

## 1.2.24

## 1.2.23

## 1.2.22

## 1.2.21

## 1.2.20

## 1.2.19

## 1.2.18

## 1.2.17

## 1.2.16

## 1.2.15

## 1.2.14

## 1.2.13

## 1.2.12

## 1.2.11

## 1.2.10

## 1.2.9

## 1.2.8

## 1.2.7

## 1.2.6

## 1.2.5

## 1.2.4

## 1.2.3

### Patch Changes

- 141a90b: 统一 caret 方向图标为 16×16 viewBox，与其他 normal 图标尺寸一致。

## 1.2.2

## 1.2.1

## 1.2.0

## 1.1.36

## 1.1.35

## 1.1.34

## 1.1.33

## 1.1.32

## 1.1.31

## 1.1.30

## 1.1.29

## 1.1.28

## 1.1.27

## 1.1.26

## 1.1.25

## 1.1.24

## 1.1.23

## 1.1.22

## 1.1.21

## 1.1.20

## 1.1.19

## 1.1.18

### Patch Changes

- 503ad2b: 重构条件编辑器数据模型与求值机制；@cat-kit/\* 依赖结构调整为 peerDependencies；各类构建配置与类型修复

## 1.1.17

## 1.1.16

## 1.1.15

### Patch Changes

- 696fdb8: 新增表单类图标：cascader、tree-select、multi-tree-select、auto-complete、file-picker、slider、date-range-picker、multi-select、password-input、number-range-input；重构 input、textarea、select、number-input、checkbox、radio、switch、date-picker 样式

## 1.1.14

## 1.1.13

## 1.1.12

## 1.1.11

## 1.1.10

## 1.1.9

### Patch Changes

- ca68f74: chore: republish all packages since 1.1.8 was not published

## 1.1.8

## 1.1.7

## 1.1.6

## 1.1.5

## 1.1.4

## 1.1.3

## 1.1.2

## 1.1.1

## 1.1.0

## 1.0.15

## 1.0.14

### Patch Changes

- 3da006a: - desktop: 重写 expression-editor，移除 lexical 依赖；batch-edit 合并精简实现
  - desktop: action / cascade / code-editor / dialog / layout / number-input / table / tree 体验与样式细节优化
  - icons: 新增 dot 图标
  - styles: 调整 spring 动效曲线
  - compositions: 精简 use-drag 内部实现

## 1.0.13

## 1.0.12

## 1.0.11

## 1.0.10

## 1.0.9

### Patch Changes

- 81dbe41: 重构 use-lock -> use-user-action, 更加符合直觉
- 组件优化

## 1.0.8

### Patch Changes

- f758a81: 修复样式问题

## 1.0.7

### Patch Changes

- a91e7a8: 新增面包屑组件

## 1.0.6

### Patch Changes

- ab2d8e6: 新增一个 vite 包

## 1.0.5

### Patch Changes

- Refresh generated icon components and update icon rendering output.

## 1.0.4

## 1.0.3

### Patch Changes

- Fix published package manifests to strip `exports.development` conditions from npm tarballs during release.

## 1.0.2

### Patch Changes

- 修复发布流程，确保发布到 npm 的内部包依赖不会保留 `workspace:*`，而是展开为对应版本号。

## 1.0.1
