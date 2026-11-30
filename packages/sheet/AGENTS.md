# AGENTS.md — @veltra/sheet

Vue 电子表格编辑器（USheet）。模型 / 命令 / 公式 / IO / 渲染内核全在 npm 包 `infinitable`（`/sheet`、`/sheet/io` 子路径与主入口公式 API），本包只做工具系统与 Vue UI 编排，**不 re-export 引擎符号**，消费方直导。

引擎本身的分层与限制查上游（docs-search slug `infinite-table`）。

## 结构

```
src/
├── tools/        # 工具注册表 + SheetContext 门面（不 import 组件层）
├── components/   # 组件 UI 编排，Vue 只在这一层
├── types/        # SheetProps / SheetEmits / SheetExposed
└── index.ts      # 纯 re-export，无副作用
```

## 硬约束

- **写操作一律走命令**：`setCellValue` / `setCells` / `setCellFormula` / `setCellStyle` / `setRowStyle` / `setColStyle` / `mergeCells` / `insertRows` / `insertImage` / `removeImage` / `updateImage` 等经 `defaultCommandRegistry` → `sheet.history`；`Sheet.applyPatch` 是唯一变更通道。`Sheet.setCell` / `setCellStyles` 等类方法是引擎内部入口，非公开 API，不要用。
- **工具只经 `SheetContext`**，不暴露 `Sheet` 实例，扩展天然可 undo。样式工具栏优先 `applyStyle`（整行 → `rowStyles`，整列 → `colStyles`，局部 → 逐格），读外观用 `getEffectiveStyle`。
- **工作簿结构操作**（增删改名 sheet）走 `Workbook`，**不进 undo**，也不经 `SheetContext`；tabs UI 直接调 `Workbook`。
- **内置工具是纯数据**（`BUILTIN_TOOLS`），`defaultToolRegistry` 构造时装入。**禁止 side-effect-only import 做注册**——入口被判无副作用时整段注册会被摇掉，工具栏变空。
- **`infinitable` 无深路径导出**（仅 `.`、`./sheet`、`./sheet/io`、`./pivot`）；官方未导出的符号属于内部实现。
- **组件样式**：`components/<name>/` 含 `index.ts` + `style.ts`，一级 `*.vue` 首部 `import './style'`；`bun run style:check` 校验。
- **弹层打开用 `setTimeout(0)`**，不要用 `queueMicrotask`——否则同一次 click 冒泡会立刻关掉面板。

## USheet

- Props：`workbook?`、`rows?`(100)、`cols?`(26)、`showToolbar?`、`showFormulaBar?`、`showTabs?`、`showRowHeader?`(true)、`showColHeader?`(true)、`colResize?`(false，readonly 下放开列头拖拽，落定 emit `col-resize-end {col,width}`)。Exposed：`workbook`、`getActiveSheet()`、`getContext()`、`getGrid()`。
- **宿主必须给高度**：`.u-sheet` 是 flex 列，grid `flex:1; min-height:0`。
- 样式 `import '@veltra/sheet/components/sheet/style'`；BEM 元素用 `m.e(name)`，**不要**用单参 `m.bem` 当元素（会丢 `__grid` 等规则）。
- 工具栏组序 `history | cell | text | edit | insert | file`。行列插入/删除与冻结**只在右键菜单**。「函数」弹框与公式栏 fx 是同一组件 `functions-popup.vue`；选中仅 emit，由公式栏 `insertFunction(name)` 进编辑态输出 `=NAME()`，不参与事务。
- **右键菜单按目标分流**：
  - 普通格：合并/取消合并、数据格式（日期 / 千分位金额 / 大写金额 / 小数位数，经 `applyNumFmtToSelection` → `applyStyle` 写 `numFmt`，可 undo）、超链接、插入图片（浮动）、嵌入图片（`insertCellImage` 入活动格，已有则覆盖）。
  - 超链接：按格状态出「插入」或「编辑 / 取消」，弹窗 `hyperlink-popup.vue`（地址必填，显示文本留空沿用单元格内容），confirm 写 `setCellLink`。
  - 嵌入图格：只出图片菜单（预览 / 图片超链接 / 取消 / 转浮动 / 替换 / 移除），不出普通格项——右键语义是图片。`cellImageToFloat` 事务内 `insertImage` + `removeCellImage` 为单 undo 单元。readonly 禁用全部写入项。
  - 行号出上下插入行 / 删除行 / 行高 / 冻结；列头出左右插入列 / 删除列 / 列宽 / 冻结。行高列宽经门面批量应用到选区，不进 undo。
  - 悬停链接格出 tooltip（`use-cell-link-tooltip.ts`，浮层 `__link-tooltip`）。
- **SheetGrid 按 sheet LRU 缓存**（容量 3）：命中只翻可见性，`structure-change` / 尺寸变化 / 导入替换则重建。
- **单元格级只读**（填报场景）：`setCellReadonly` / `setRangeReadonly` / `isCellReadonly` 标记，SheetGrid 自动拦截编辑。工具栏 / 公式栏不经 grid 守卫，填报宿主应全部隐藏（参考 `playground/src/sheet-data-entry`）。

## 图片与链接

- 门面：`insertImage(input)` / `removeImage(id)` / `updateImage(id, patch)` / `getImages()` / `onImageChange(handler)`，读写走命令与事件。
- 入口：工具栏 `insert-image`（`UFilePicker`，本地文件 + URL 并存）；右键「插入图片」/「嵌入图片」直拉系统文件框。共享逻辑在 `components/sheet/insert-image.ts`。
- **链接点击由组件接管**：构造 SheetGrid 时传 `openCellLinkOnClick: false`。链接格单击直开；图片链接（浮动/嵌入）单击先 `messageConfirm` 再 `window.open`（防误触）。事件仍原样 emit 给宿主。
- **浮动图右键独立菜单**（`float-image-menu.ts` 消费 `floatObjects.onContextMenu`）：预览 / 设置超链接 / 取消超链接 / 嵌入单元格 / 删除图片，引擎保证不穿透格菜单。「嵌入单元格」= `embedFloatImageToCell`（单 undo 单元，src 优先、无 src 迁 data 字节）。「预览」走 `UImagePreviewer` lightbox（`popup-helpers.ts` 的 `imagePreviewSource` 归一 src/data 源）。
- **`style.ts` 必须引 `image-previewer/style` 与 `message-confirm/style`**：组件直 import 无 resolver 兜底，漏引即无样式。

## 导入导出

- 工具栏 `import` 直拉系统文件框（`import-file.ts`）；`export` 为弹层选 xlsx / csv。
- **大 xlsx 在 Web Worker 解析**（`popups/import.worker.ts` → `importXlsx(buffer, onProgress)`）。worker 返回快照数组，主线程**不再 restore 重建临时工作簿**，确认后快照直接替换目标（`replaceWorkbookWithSnapshots`）。导出对称在 `tools/export.worker.ts` 序列化，`download.ts` 采集快照发起，失败回退主线程。行高随 `SheetSnapshot.rowHeights?` 跨 worker 与持久化传输。
- 分片构建按 10% 粒度回报进度；遮罩用 sheet 自绘的 `.u-sheet__loading-mask`（动画上、文字下同层），不动 desktop Loading 组件。

## 构建

- **pack entry 必须显式列出**：`src/index.ts`、`src/components/sheet/style.ts`、`src/components/sheet/popups/import.worker.ts`、`src/tools/export.worker.ts`。worker 经 `new Worker(new URL())` 引用，非 import 可达，unbundle 模式下不列进 entry 就不编译进 dist。
- **worker 需二次自包含打包**：build 任务 = `vp pack && bun scripts/build-workers.ts`。主构建留下的 worker 产物含 `import('infinitable/sheet')` 裸说明符（infinitable 是 peer），而宿主只把 worker 当静态资源拷贝、不做依赖解析，浏览器直接执行必失败。`build-workers.ts` 对两个 worker 各跑一次无 external 打包，把 `infinitable` + `@cat-kit/core` inline 进产物（约 130KB / 190KB gzip，整包无法按导出裁剪）。主构建仍负责 worker 的 `.d.ts`。
- **neverBundle**：`peer` + `/^infinitable(\/|$)/`；treeshake `moduleSideEffects` 保留 `components/sheet/style.ts`。
- **测试**：默认 node，需 DOM 的文件头加 `// @vitest-environment happy-dom`；canvas mock 在 `__test__/`（`grid-setup.ts` 挂 `canvas-mock.ts`，node 环境自动跳过），`setupFiles` 指向它；`server.deps.inline: ['infinitable']`。

## 已知限制

公式栏补全 / 引用选择仅 fx 输入栏，网格内编辑器无同等能力。其余模型与渲染层限制（undo 分栈、替换语义、浮动图片、xlsx round-trip）随 `infinitable/sheet`。

## 验证

```bash
cd packages/sheet && vp test
vp run -F @veltra/sheet build
```
