# @veltra/sheet

## 4.3.3

### Patch Changes

- 70f26e3: 升级 `@cat-kit/core` 与 `@cat-kit/fe` peer 依赖范围至 `^1.3.0`。

## 4.3.2

### Patch Changes

- f037203: 变更桌面端、移动端、AI 与 Sheet 组件字号统一使用主题 `font-size-*` token，调整默认主题辅助字号 `font-size-assist` 档位为 `11px` / `12px` / `13px`，并使表单错误提示与 `UText` 预设随主题字号联动。

## 4.3.1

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

## 4.3.0

### Minor Changes

- b16f066: 升级 `infinitable` peer 依赖至 `^0.4.0` 并适配 0.4 接口：`@veltra/sheet` 与 `@veltra/desktop`（`UFileViewer` 表格预览）同步切换至 `infinitable/sheet/io` 导入导出子路径、`SheetRange` / `SheetCellStyle` / `SheetCellStylePatch` / `SheetSelectionState` 类型名及 `SheetGrid.destroy()`。
  
  ```ts
  // 旧
  import { importXlsx, type CellRange } from 'infinitable/sheet'
  
  // 新
  import type { SheetRange } from 'infinitable/sheet'
  import { importXlsx } from 'infinitable/sheet/io'
  ```
- b16f066: 精简主题 CSS 变量注入体系：全局 token 收拢至约 93–95 个，核心 15 色改为输出 `--u-*-rgb` 三元组配合 `rgba()` 透明叠层；不再向 `html` 预生成 `-a-*`、`-light-*` / `-dark-*`、`-alpha` 变量及默认组件级变量（改由各组件样式按需 fallback，主题对象显式声明时才覆写）；`@veltra/styles/theme` 移除 `componentCssVarsLight` / `componentCssVarsDark` / `componentCssVarsLightDecls` / `componentCssVarsDarkDecls` 导出。
  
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

## 4.2.0

### Minor Changes

- 2fc5869: 组件样式改为随组件模块自身按需加载：组件 SFC 的 script 首部 `import './style'`，宿主显式 `import { UButton } from '@veltra/desktop'` 即可获得对应样式（依赖组件样式一并带出），不再需要 `@veltra/vite` resolver 或手动 `import '@veltra/desktop/components/<name>/style'`。未用到的组件与样式保持同粒度 tree-shake。`@veltra/vite` 已废弃并在 npm 标记 deprecate；全量样式入口 `@veltra/<pkg>/style` 与 `install` 全局注册不受影响。

## 4.1.5

### Patch Changes

- Updated dependencies [d6ba097]
- Updated dependencies [bf4bcdd]
  - @veltra/desktop@2.0.0
  - @veltra/styles@2.0.0
  - @veltra/utils@2.0.0

## 4.1.4

### Patch Changes

- bbe7500: 更新 `infinitable` 依赖至 `^0.3.4`，并适配 0.3 破坏性变更：`SelectionModel` 移除 `clear()`，测试改用 `restoreState({ activeCell: null, ranges: [] })` 置空选区。
- 6e6a150: 修复 xlsx 导入/导出 worker 在宿主生产构建下必失败的问题（`Failed to resolve module specifier 'infinitable/sheet'`）。
  
  - **根修**：主构建的 worker 产物含裸说明符（`infinitable` 是 peer），宿主 Vite 生产构建只把 worker 当静态资源拷贝、不做依赖解析，浏览器原生执行必失败（dev 下因 onerror 走主线程回退被掩盖）。新增 `scripts/build-workers.ts`，`vp pack` 后对两个 worker 入口各跑一次无 external 打包，把 `infinitable` + `@cat-kit/core` inline 进 `dist/**/popups/import.worker.js` 与 `dist/tools/export.worker.js`（文件名与相对位置不变；各约 700KB 原始 / 172KB gzip——引擎 dist 为预打包单文件，无法按导出裁剪）。
  - **兜底**：`import-file.ts` / `download.ts` 收到 worker `{ ok: false }` 时改为回退主线程（原先直接 reject 弹错），worker 产物在任何宿主环境下最多退化为一次主线程卡顿。
  - 新增 worker `{ ok: false }` 回退单测；修复 `import-file.test.ts` 在 happy-dom 自带 Worker 下的既有不稳定（统一替换为可编程 worker 替身）。

## 4.1.3

### Patch Changes

- ce4a88c: 内置工具改为 `BUILTIN_TOOLS` 数据，由 `defaultToolRegistry` 构造时装入；移除主入口对 `builtin` 的 side-effect 导入，避免打包器误判无副作用而跳过注册导致工具栏为空。

## 4.1.2

### Patch Changes

- 74b668e: refactor(deps): infinitable 转为对等依赖由宿主统一提供。@veltra/sheet 声明非可选 peer（`^0.2.2`）；@veltra/desktop 声明可选 peer（`peerDependenciesMeta.optional`），未安装 infinitable 时文件预览的电子表格预览按既有降级逻辑显示不可用，宿主不再被强制安装表格引擎，也避免宿主直连 infinitable 时出现双副本
- 8937c82: feat(sheet): 公式引用拾取对齐 Excel Point mode——拾取会话中点击画布任意格替换上次插入的引用且编辑不中断（此前会失焦提交残缺公式），shift+点选扩展与普通点选同路径替换（`A1` → 点 `C5` 变 `C5`，shift 点 `C5` 变 `A1:C5`）；点选被编辑格自身忽略（防循环引用）。新增画布引用染色框：编辑公式时按文本扫描逐引用上框（蓝/绿/红按出现顺序循环），手输/拾取/替换实时跟随、提交即清除（引擎 `SheetGrid.setHighlightRanges` 通道 + `scanFormulaReferences`）。依赖引擎 infinitable 0.2.1
- 8937c82: feat(sheet): 函数参数格支持 shift+点选批量扩展——引用拾取期点选后按住 shift 点击其它格，上次插入的引用被替换为「首次拾取锚点 → 点击格」的范围（A1 → shift 点 C5 → A1:C5，可连续扩展）；输入任意字符即结束延续。依赖引擎 infinitable 0.2.0（`resolveShiftSelectAnchor` 锚点 hook 与 `SelectionInterceptMeta` 回交元信息）
  
  fix(sheet): 修复单元格嵌入图替换或移除后再嵌入始终显示第一张图（引擎 `refreshImageCell` 换 URL / 移除时同步失效 cell 级位图缓存）

## 4.1.1

### Patch Changes

- 9f80298: feat: 浮动图与按格嵌入图互转——浮动图右键「嵌入单元格」、嵌入图右键「转为浮动图片」、空白格右键「嵌入图片」入活动格；链接打开由组件接管：单元格链接单击直开新标签、图片链接单击确认后打开（引擎 `openCellLinkOnClick` 已关闭）；依赖 infinitable 升级至 ^0.1.8

## 4.1.0

### Minor Changes

- bd487ea: 单元格超链接与图片右键 UI（hyperlink-image-ui 单位）
  
  - 单元格超链接：body 右键按目标格状态出项（无链接「插入超链接」/ 有链接「编辑超链接 / 取消超链接」），配置弹窗（地址必填 + 显示文本留空沿用原值），悬停链接格显示 URL tooltip
  - 图片：目标格含嵌入图时 body 菜单附加图片四项（预览 / 图片超链接 / 取消超链接 / 移除图片）；浮动图右键独立菜单（预览 / 设置超链接 / 取消超链接 / 删除图片），右键不穿透到格
  - 预览打开全局 lightbox 大图（复用 @veltra/desktop 的 UImagePreviewer：缩放/平移/关闭）
  - SheetContext 透出 cell link（setCellLink / getCellLink / clearCellLink）、cell image（insertCellImage / removeCellImage / getCellImage / hasCellImage）与 onCellImageChange 订阅
  - SheetEmits 新增六个事件透传：cell-link-hover / cell-link-leave / cell-link-click / image-link-click / cell-image-change / float-context-menu

## 4.0.0

### Major Changes

- d32074a: USheet 移除原生滚动条档，`scrollbar` 回退 boolean 形态
  
  - `SheetProps.scrollbar` 类型从 `boolean | ScrollbarOptions` 收窄为 `boolean`：`{ mode: 'native' }` 原生档与对象形态（`mode: 'canvas'` 及 `visibility` / `hideDelay` / `reserve` 显示策略）不再从组件暴露。引擎 `infinitable` 的原生滚动条能力不受影响，确有需要的宿主可直连 `SheetGrid` 配置
  - 缺省 `true`（画布常驻档）与 `false`（整体关闭）语义不变；变化触发网格重建
  - 历史沿革：对象形态由原生缺省档提交（scrollbar 扩为全形态透传）引入，组件内除切换原生档外无使用方，随原生档一并移除
- 2d8bed1: USheet 缺省滚动条切回画布常驻档（true）
  
  - `SheetProps.scrollbar` 缺省从原生档 `{ mode: 'native' }` 改为 `true`——引擎归一化为画布常驻档（canvas always + reserve）：滚动条常驻画在画布内，`reserve` 只在画布内预留轨道，不占页面布局、不遮挡单元格
  - 需浏览器原生滚动条（独立 gutter 渲染、不遮挡最底行/最右列）的宿主显式传 `:scrollbar="{ mode: 'native' }"`
  - `scrollbar: false` 整体关闭、`true` 与对象形态（`mode: 'canvas'` 回画布档，含 `visibility` / `hideDelay` / `reserve` 显示策略）透传语义不变；对象形态仍为构造期选项，引用更替触发网格重建（勿在模板内联对象字面量）

### Patch Changes

- d32074a: 修复先冻结行再冻结列（或反序）时另一轴冻结范围被放大到全部行/列的问题
  
  - 行头/列头右键菜单的「冻结到当前行/列」改以**右键命中的行/列**为准（未传命
    中坐标时回落选区末端，兼容旧调用方）：此前冻结目标取自活动选区末端，而先冻
    结一轴会残留整行/整列选区（横跨全部列/行），另一轴表头右键判定「落点在选区
    内」保留选区，冻结即被放大到全部列/行——冻结线远在视口外，表现为冻结不生效
  - 插入/删除/行高列宽等其余菜单项仍按既有「作用于选区」语义不变
- d32074a: 升级 infinitable 至 0.1.7：引擎新增单元格超链接（自动外观/悬停手型/单击打开）、图片嵌入单元格（随格缩放/行列平移）、图片超链接、浮动图片右键不穿透能力，USheet 经 SheetGrid 自动接线生效

## 3.0.0

### Major Changes

- b79cf33: USheet 缺省滚动条切换为引擎原生模式，scrollbar 扩为全形态透传（infinitable ^0.1.4）
  
  - @veltra/sheet：`SheetProps.scrollbar` 扩为 `boolean | ScrollbarOptions`（类型从 `infinitable/sheet` 导入）全形态透传；缺省从画布悬浮滚动条（true）改为原生档 `{ mode: 'native' }`——浏览器原生滚动条在独立 gutter 渲染（`scrollbar-gutter: stable`），不再遮挡最底行/最右列单元格；`scrollbar: false` 整体关闭语义不变（显式传 false 的宿主不受缺省切换影响）；`scrollbar: true` 与对象形态（`mode: 'canvas'` 回画布档，含 visibility / hideDelay / reserve 显示策略）按引擎语义透传。对象形态为构造期选项，引用更替触发网格重建（同 header / editors 的稳定引用约定，宿主勿在模板内联对象字面量）
  - @veltra/desktop：file-viewer 的 Excel/CSV 预览（SheetGrid readonly 直连）随 `infinitable` 升至 ^0.1.4 一并声明（fixed 组口径）；预览未显式配置 scrollbar，引擎缺省画布档行为不变
  - `infinitable` 依赖三处（@veltra/sheet / @veltra/desktop / playground）统一升至 ^0.1.4（原生滚动条模式所在版本线；版本号合入时序以上游 npm 发版为准）
- 75b9d4a: 删除 @veltra/sheet-core 包：模型 / 命令 / 公式 / IO / SheetGrid 全部直连 npm 包 infinitable（^0.1.3）
  
  - @veltra/sheet：peer 移除 `@veltra/sheet-core`，新增依赖 `infinitable@^0.1.3`；引擎符号从 `infinitable/sheet` 导入，公式注册表 API（registerFormulaFunction / listFormulaFunctions / formulaError）从 `infinitable` 主入口导入；函数面板与补全切换官方 FormulaFunctionInfo 形状（meta.params 为 `{ name, optional? }` 对象数组，分类口径以官方注册表为准，如 SUM 归「常用」）
  - @veltra/desktop：file-viewer 的 Excel/CSV 预览改经动态 `import('infinitable/sheet')`（infinitable 升 ^0.1.3，不再是 optional peer 降级场景）；smart-table 不变
  - 公式自定义函数注册形状：`registerFormulaFunction(name, { meta: { params: [{ name }], description }, impl })`（旧字符串数组 params 不再接受）
  - 上游配套：infinitable 0.1.3 新增导出 NumFmt / TypedEventEmitter / replaceWorkbookWithSnapshots（+SheetReplaceItem）

## 2.8.1

### Patch Changes

- f8b839f: patch 通道版本对齐：与 2.8.0 内容一致，无额外代码变更（2.8.0 已包含 scrollbar 属性与 grid 层官方 infinitable/sheet 迁移）。

## 2.8.0

### Minor Changes

- 0d36efb: USheet 新增 `scrollbar` 属性（默认开启，`false` 关闭）：透传 infinitable 引擎内建画布滚动条——内容溢出的轴在画布右/下缘绘制滚动条，支持拖拽滑块、点按轨道跳转，滚轮/触控/惯性滚动联动；几何刷新由引擎内部驱动（列宽/行高变更、容器 resize 即时更新），宿主零接线。需配合 `infinitable >= 0.1.2`。

## 2.7.0

### Minor Changes

- 51cd500: - sheet/sheet-core: 新增列宽拖拽开关 `SheetGridOptions.colResize`（u-sheet prop `colResize`，缺省 false 行为不变）——`readonly` 下置 `true` 仅放开列头列宽拖拽手柄，行高拖拽与单元格编辑入口仍关闭，供只读预览宿主微调列宽；非 readonly 本就允许拖拽，置 `true` 无额外作用
  - 列宽拖拽落定新增宿主通知：`SheetGridOptions.onColResizeEnd` 回调 / u-sheet `col-resize-end` 事件，载荷 `{ col, width }`（列索引与夹取后最终宽度），在拖拽写模型（`sheet.setColWidth`，不进 undo）之后触发

### Patch Changes

- 351dae9: - sheet-core: grid 容器 resize 观察改为双层 requestAnimationFrame 延迟量取（等布局稳定），且量到宽或高为 0 时跳过 resize 保留现值——修复报表查看器初次挂载时画布高度被写成 0、容器随之塌陷后 ResizeObserver 不再触发的白屏死锁（此前需手动 window resize 才恢复），并补对应单测

## 2.6.0

### Minor Changes

- e1caa6c: - grid 层引擎由 @visactor/vtable 切换为 npm 包 infinitable：sheet-core 门面重写、vtable 消费点改接新门面，源码与构建配置统一走 infinitable 单入口，依赖收敛为 `infinitable@^0.1.0`
  - 新增列头覆盖层与类型化编辑器路由机制，支持按字段类型挂接编辑器
  - 交互修复收尾：引用拾取手势抬手收敛回交、初挂选区绘制时序等引擎侧问题修复，并补齐配套单测与 e2e 断言

## 2.5.8

### Patch Changes

- bbc3464: - sheet-core：深导入 `@veltra/sheet-core/core/*` 一律补 `.js` 后缀（exports `./*` 原样映射到 `dist/*`，不做扩展名补全，无后缀请求 tsc 报 TS2307）
  - sheet-core：`core/events` 列入 pack entry，补上缺失的 `dist/core/events.d.ts`（消费方 `@veltra/sheet` 深导入该模块时类型此前解析不到）
  - sheet：源码内 sheet-core 深导入补 `.js` 后缀，移除 tsconfig 的 `paths` 兜底与配套 `references`

## 2.5.7

### Patch Changes

- d0245d7: - 表格编辑器（TableEditor）：新增只读模式（`readonly` 下控件只读，操作列与空态「添加」不渲染）；表头列级错误指示（文字标红 + 感叹号气泡展示各行明细）；单元格校验（控件 `change` 懒触发）与 Enter/Tab 键盘导航；新增/复制行后自动聚焦新行首个可编辑单元格；取消编辑态/文本态二分，输入控件常驻渲染；单元格与表头渲染迁移至列 `render` / `nameRender` 通道，修复只读切换后单元格滞留纯文本，新增 `#header:key` 表头插槽
  - 批量编辑（BatchEdit）：表单支持弹框交互模式；透传根节点 attrs 并补齐弹框样式
  - 文件预览（FileViewer）：支持 OFD 文件预览（peer 依赖新增 `@veltra/ofd-core`，可选）
  - 文字提示（UTip）：新增 `type` 主题配色（primary/info/success/warning/danger，实色背景 + 白色文字）
  - 表格（Sheet）：新增 fx 按钮与分类函数弹框；引用选择与函数弹框期间保持目标格高亮
  - 公式内核（SheetCore）：新增公式函数分类元数据与求值上下文，补充 32 个公式函数

## 2.5.6

No changes in this release.

## 2.5.5

### Patch Changes

- 9f3c29a: - 样式模型落地 numFmt 数字显示格式，右键菜单支持设置日期/千分位金额/大写金额/小数位数
  - xlsx 导入导出打通四类 numFmt
  - 浮动图片支持 URL 来源与 contain 等比缩放；插入图片弹层支持 URL 输入
  - 公式引擎支持易失性函数，新增 TODAY / NOW / RAND / RANDBETWEEN

## 2.5.4

### Patch Changes

- 3501e45: 修复 Select 等组件样式变量绑定错误与非标 Token：
  - Select / AutoComplete / Contextmenu 修复选项误绑 `--u-nav-*` 侧栏变量的问题，补充对应组件级外观 token 并适配明暗对比度
  - 纠正 Card / DualNav / Breadcrumb / ProgressNodes / ConditionEditor / ExpressionEditor / RichTextEditor 等多处非标与缺失 token 引用
  - 统一修正 `text-color, secondary` 为规范 token `text-color, second`

## 2.5.3

### Patch Changes

- 5548294: 适配 `@cat-kit/core` 1.2：用 `copy()` 替代已移除的 `o().copy()`，peer 最低版本提升至 1.2.1。

## 2.5.2

### Patch Changes

- 4f2903a: - 修复工具栏组件缺失 UTip 导入导致工具提示无法正常渲染的问题。

## 2.5.1

### Patch Changes

- 293879a: - 支持浮动图片滚轮滚动与移动端触控拖拽滚动；移动端只读与非只读模式下触控滑动与图片选中的手势互斥联动。
  - 修复多 sheet 导入样式串色、主题色映射、换行行高估算、换行符渲染消失与字数截断问题。
  - 修复默认选区及点击合并单元格时选区框未包裹完整合并范围的问题。
  - 修复 xlsx 导入及合并格边界边框丢失问题。
  - 优化公式栏展开交互为悬停/聚焦时展开，避免选中即遮挡网格。

## 2.5.0

### Minor Changes

- 98008b5: Remove UReportDesigner / UReportViewer and the report kernel from @veltra/sheet. Report UI now lives in downstream apps; this package keeps USheet only.

## 2.4.0

## 2.3.4

### Patch Changes

- d6144bb: 导出与导入底层逻辑统一收敛至 `@veltra/sheet-core`，移除对 `hucre` 的直接依赖。

## 2.3.3

### Patch Changes

- c951706: - `@veltra/sheet-core`：优化表格网格与浮动图性能。改用 `customComputeRowHeight` 按需获取行高并预置列宽，避免全量行高数组遍历与反复重绘；优化单元格遍历与图片图层 DOM / ObjectURL 管理。
  - `@veltra/sheet`：优化 sheet 切换激活逻辑，避免切 tab 时全量重放列宽与重复同步模型。
  - `@veltra/ai`：优化 AI 对话样式。加固 Markstream 变量作用域与小屏列表边距，调整折叠工具项与输入框层级阴影样式。

## 2.3.2

### Patch Changes

- a249243: - `@veltra/sheet-core`：解耦 `SheetGrid` 等渲染层符号至独立子路径 `@veltra/sheet-core/grid`，避免主入口把 `@visactor/vtable` 类型图拉入无头 TS 程序；优化 xlsx 导入性能，只遍历有效 cells Map，并对超大空白格式格设置紧邻带限制，避免极端表格卡死。
  - `@veltra/sheet`：适配 `@veltra/sheet-core/grid` 导出与 xlsx 导入选项。
  - `@veltra/desktop`：file-viewer 动态导入适配 `@veltra/sheet-core/grid`。

## 2.3.1

### Patch Changes

- 2de2112: - 修复 UPalette 对非 `#RRGGBB` 颜色（xlsx 8 位 ARGB、`rgb()` 等）解析错误导致圆形指示器不显示绑定颜色的问题；sheet-core 导入时将 8 位 ARGB 归一为 `#RRGGBB`
  - UNumberInput：步进值为 1 时不再播放数字滚动动画
  - 修复报表数据预览使用未提交的旧 SQL 导致取数为空的问题（预览前自动落草稿）

## 2.3.0

### Minor Changes

- afee8a6: 新增行/列默认样式：`Sheet.setRowStyle`/`setColStyle`（部分合并语义，经命令进 undo），有效样式 = 列 → 行 → 格字段级叠加（`getEffectiveStyle` / `composeCellStyles`）；`SheetSnapshot` 与 `SnapshotPatch` 新增 `rowStyles`/`colStyles`/`colWidths`，随 `restoreContent` 还原；列宽随快照持久化（对称 `rowHeights`，不进 undo）；报表新增 `apply-style` 工具，设计器/查看器/导出适配行列样式。

### Patch Changes

- 65f2e60: 优化报表设计器绑定格徽章样式：整格实心彩底 + 居中文字改为极浅同色系底色 + 左对齐「强调色聚合标签徽章（CustomLayout.Tag）+ 深灰字段名」，五预设配色更新；`binding.ts` 新增 `formatBindingPlaceholderParts` 分段输出聚合标签与字段标签。

## 2.2.0

### Minor Changes

- f50aa44: 按 ADR-0005 重写报表展开引擎（breaking）：`ReportBinding` 以 `expand: 'down'|'right'|'none'` / `rowParent` / `colParent` / `aggregate`（`select`→`list`，新增 `max`/`min`）/ `mergeSpan` 描述布局；删除 `ReportRole` / `leftParent` / `resolveReportRole` 等坐标反推符号；新增设计预设 `preset`（引擎不读）、`ConditionalRule.field`/`scope`、`ReportTemplate.version`（当前 `1`，缺失或高于当前版本载入报错，存量模板须重建）；`UReportViewer` 暴露 `exportXlsx()`；`formatCellAddress`/`parseCellAddress` 支持多字母列。
- d4af4c4: `UReportDesigner` 设计器完备（ADR-0001 决策 4 / ADR-0003 决策 2）：迁入 Action Pill 悬浮编辑卡（选中绑定格就地切换角色 / 配置聚合 / 排序 / 清除绑定，分组锚点守卫不允许降级明细）、拓扑连线覆层（SVG 弧线高亮父子扩展依赖）与条件规则对话框（运算符按字段类型映射、拖拽/按钮排序、样式预览）。新增 `template` prop 载入既有 `ReportTemplate` 继续设计（恢复网格绑定与设计态数据集，内嵌连接按 id 合并进 `v-model:connections`，describe 自动恢复字段缓存）。预览模式内嵌 `UReportViewer` 路径展示真实取数展开的填充报表（Filter Bar 按绑定数据集参数并集自动生成），切回设计态绑定不丢。预览态一键导出样式保真 XLSX（条件样式已在 `renderReport` 展开阶段打平进快照，ADR-0001 决策 2；列宽经 VTable 运行时捕获随导出写入）。新增 peer `@veltra/compositions`（条件规则对话框拖拽排序；desktop 既有 peer，宿主无新增安装负担）。
- 9a6c545: 新增报表设计器 `UReportDesigner` 最小闭环（ADR-0003 决策 2 / ADR-0004 首个消费者）：`connector` 必填 + `v-model:connections`（纯序列化连接对象，仅驻留内存，持久化由宿主掌控）+ 可选 `workbook`。数据中枢 drawer 适配 `DataConnector`——连接 CRUD（删连接级联删其数据集）、真实测试连接（新建草稿同样可测）、SQL 数据集编辑、`${param}` 参数提取与元数据覆盖、describe 字段解析（字段缓存供字段面板 catalog）、记录预览（按参数默认值取数）。字段面板 HTML5 拖拽落格写 Cell Meta 绑定（绑定格式不变，角色推导与 playground 旧设计器一致）；绑定单元格升级为带角色色彩的富渲染徽章（`resolveCellRenderer` 首个消费者，未绑定格回落默认渲染）。expose `getTemplate()` 返回含 meta 绑定与内嵌数据集定义的 `ReportTemplate`。Action Pill / 拓扑连线 / 条件规则对话框 / 预览模式 / XLSX 导出留待后续 ticket。
- 8cf22ba: 新增报表纯 TS 内核与数据连接器（ADR-0003 决策 1/3）：`renderReport`（模板 + records → Filled Report 快照，分组/小计/总计/矩阵展开与条件样式打平）、绑定（`REPORT_META_NAMESPACE` / `createReportBinding` / `resolveReportRole` 等）、条件规则（`evaluateCondition` / `evaluateConditionalStyle`）、查询参数（`${param}` 提取 `extractParamIds` / `buildParamDefs` / `resolveBoundDatasetParams`）自 playground 迁入 `src/report/` 并从主入口导出；新增 `DataConnector` 接口与 `createHttpConnector({ endpoint })`（`test`/`describe`/`query` 三端点契约，业务错误 `200 + { ok: false, error }` 分叉、无版本段）。playground 旧纯 TS 模块删除、改为从包消费；前端包保持零数据库驱动、零 Node-only 依赖。
- 7223ada: 新增报表查看器 `UReportViewer`（ADR-0003 决策 2）：`connector` + `template` 必填 props，内部完成「从模板实际绑定的数据集提取查询参数并集 → 生成 Filter Bar（text/number/date/date-range/select 控件映射）→ 经连接器取数 → `renderReport` 展开 → 只读展示」运行态闭环；expose `refresh()` 主动刷新；取数有 loading 遮罩、业务错误（`ok:false`）有可读错误提示。模板形态升级为自包含 `ReportTemplate`（`SheetSnapshot` + 内嵌数据集定义 `datasets`，含完整连接对象，可 JSON 序列化流转）；report 内核新增 `getTemplateDatasets` / `getBoundDatasetIds` / `resolveTemplateParams` / `resolveParamDefaults` / `fetchTemplateRecords` 纯函数。Filter Bar 值规范化 helper（`parseDateRangeValue` / `resolveNumberParamValue` / `patchParamValues`）自 playground 迁入为单一事实源。样式入口 `@veltra/sheet/components/report/style`。
- d37ae9b: 新增单元格渲染扩展口 `resolveCellRenderer`（ADR-0004）：`SheetGridOptions` / `SheetProps` 新增对称 hook，`buildColumns` 仅在宿主提供 hook 时安装按格 customLayout 分发器，按格回调（表格坐标转模型地址，合并格落锚点），返回 `undefined` 回落默认渲染；hook 不写模型、不进快照。配套导出 VTable 布局构建工具 `CustomLayout`（Container/Text/Rect…）与类型 `ICustomLayoutObj`。cell hook 性能契约（纯函数/同步/O(1)/禁大对象分配）写入 `packages/sheet-core/AGENTS.md`。
- 280a970: **Breaking**：USheet 自 `src/vue/` 迁入 `src/components/sheet/`（对齐 desktop 多组件结构），`vue/` 目录整体移除、不留兼容导出。样式入口由 `@veltra/sheet/vue/style` 改为 `@veltra/sheet/components/sheet/style`；包主入口 API（`USheet`、tools、types、sheet-core 白名单 re-export）不变，行为零变化。
- 5507330: **Breaking**：主入口不再 re-export `@veltra/sheet-core` 符号（sheet-core 独立发包，移除二传手导出）。core API（`Workbook` / `Sheet` / `SheetGrid` / 公式 / IO / 样式与图片类型等）一律 `from '@veltra/sheet-core'` 直导。`@veltra/sheet` 主入口只保留自有能力：`USheet`、tools（`createSheetContext` / `defaultToolRegistry` / `registerTool` / `unregisterTool` 等）与组件类型（`SheetProps` / `SheetEmits` / `SheetExposed`）。

## 2.1.1

### Patch Changes

- a81199d: fix(sheet): formula-bar 测试在 CI 中正确解析 @visactor/vtable 依赖

## 2.1.0

### Minor Changes

- 69e68a2: 边框系统重构（修复外边框右边/下边不生效、中间网格线丢失）：

  - `CellStylePatch.border` 边值支持 `null`（边级删除）：`border` 字段从重定义整个边集合改为
    **边级合并**——边值为对象与既有边合并、为 `null` 删除该边、未列出的边保留
    （`border: {}` 不再清除全部边框，清除需显式四边 `null`）
  - 新增 `core/style/border-presets`（`buildBorderPresetItems` / `BorderPreset` / `BorderPresetItem`）：
    边框预设生成迁入 core（纯函数），并对齐 Excel/univer「写入时同步邻居」——外边框/无边框
    同步清选区外一圈邻居的对侧边，下边框清下一行邻居 top；一次预设应用 = 单 undo 单元，
    undo 自动还原邻居格
  - 渲染层修复两条根因：未自定义的边显式回落主题网格线（`GRID_BORDER`/1px，修「只设填充
    或部分边时网格线丢失」）；主题新增 `cellBorderClipDirection: 'bottom-right'`（修「1px 右/
    下边框落在邻居格内被填充覆盖」），配合共享边双向溯源（每边 = 本格自定义边 ?? 邻居对侧
    边 ?? 网格线）与 `cell-change` 四邻样式缓存刷新
  - `vtable-theme.ts` 导出 `GRID_BORDER` 常量（sheet-grid 网格线回落共用，消除两处硬编码漂移）

- 9aa6c0c: 右键菜单增强 + 行列头菜单：

  - `@veltra/desktop` `ContextmenuItem` 新增 `divider` / `render` / `keepOpen`；导出
    `ContextmenuRootDIKey` 供内嵌组件主动关闭菜单
  - `@veltra/sheet` 行号/列头右键独立菜单（插入上下/左右 + 删除 + 冻结/取消冻结）；
    body 插入行/列改为菜单内嵌 `UNumberInput`（默认 N = 选区覆盖行/列数），不再弹独立面板
  - 修复 `deleteRows` / `deleteCols` undo 不还原删除区间内单元格数据的问题
    （`prepareDeletedCellPatches` + undo 在反向结构之后恢复）

- 9aa6c0c: 默认选区 A1 + 快照序列化选区：

  - 新建工作簿 / `addSheet` 默认选中 A1（名称框、画布高亮、fx 输入栏可用）
  - `SheetSnapshot.selection?` 往返保留选区；旧快照缺省回落 A1
  - 导出已传 `activeSheet`（写 activeTab）；hucre 不支持 OOXML `<selection>`，导入一律默认 A1

- 5b07bd5: 电子表格增强（plans/sheet-enhancement Phase 1-5）：

  - 样式系统：StylePool 按内容去重，单元格持 StyleId；背景填充 / 四边边框，命令可 undo
  - 冻结行列：模型状态持久化，VTable 映射即时生效；查找替换（显示值 / 公式原文、大小写、整格匹配，替换单 undo 单元）
  - 多 sheet：renameSheet 跨表引用跟随，removeSheet 联动引用方重算 `#REF!`；tab 栏添加 / 重命名 / 删除
  - 公式栏：名称框 + fx 输入栏，与网格双向同步（`showFormulaBar` prop）
  - 导入导出：XLSX / CSV（hucre），值 / 公式 / 合并 / 样式 / 冻结保真
  - 选区回驱：模型选区与 VTable 高亮双向同步

- 121918a: 字号弹层改为下拉列表：垂直排列（desktop `UScroll` 自定义滚动条）、当前字号高亮；
  工具栏 tooltip 方向改为 top-center。
- 9aa6c0c: fx 公式栏交互基础版：函数补全 + 画布引用选择。

  - `FormulaFunctionMeta` / `listFormulaFunctions()`；13 个内置函数补全 meta（params + 中文说明）
  - fx 输入 `=` 弹出候选（前缀过滤上限 10；↑↓ / Tab / Enter / 点击 → `NAME(`）
  - 引用选择模式：运算符/`(`/`,` 后点选/拖选插入 `A1` / `A1:B2`；blur 抑制防误提交
  - Esc 分层：先关候选再取消编辑；镜像只读期不弹补全

- 60abc6f: xlsx 导入链路性能优化（196 sheet / 76 万格实测）：

  - **快照整表替换**：`replaceWorkbook` 内部改走新命令 `RestoreSheetCommand`（`sheet.restore-sheet`，
    `SnapshotPatch` 整表补丁）——替换/undo/redo 不再逐格 `setCells`（消除主线程十万级视图同步），
    新增 `content-reset` 事件供视图层 `setRecords` 全量刷新一次
  - **批量结构事件**：`Workbook.beginBatch()/endBatch()` 合并结构事件补发（196 次 `sheets-change`
    风暴收敛为 1 次）；`replaceWorkbookWithSnapshots` 新入口直取 worker 快照数组（主线程不再
    restore 重建临时工作簿）
  - **批量合并**：`Sheet.mergeCellsBatch(ranges)`（`sheet.command.merge-cells-batch`）——导入
    1016 个合并区域 1 次命令 = 单 undo 单元，批量内相交边收集边应用与逐条语义一致
  - **样式 memo**：按 hucre 样式池共享子对象引用组合 key 缓存 StyleId，跳过重复样式解析与 intern
  - **worker 进度反馈**：`buildWorkbookFromHucre` 分片构建，按 10% 粒度回报进度；sheet 自绘
    「遮罩 + 动画 + 文字」覆盖层（readXlsx 段「正在读取文件结构…」/ 分片段「正在解析… X/Y」）
  - 选区对齐改静默（`selection.restoreState`），补漏遍历先解析行号省列解析
  - 修复：整表替换后被清空的旧格纳入重算标脏（跨表引用方缓存联动）

- 34dca61: xlsx 导入性能与交互反馈优化：

  - **解析提速**（`core/io/import.ts`）：hucre 稠密行数组空槽快速跳过 + 表格尺寸按实际使用范围收敛。实测 196 sheet / 75 万格预算套表：解析 110s → 3.5s；含「全选设边框」残留（整表 13327 行 × 16384 列空白格式格）的 sheet 不再把渲染尺寸撑到 Excel 极限，切换 30s → 0.3s
  - **解析移入 Web Worker**（`vue/popups/import.worker.ts`）：选文件后主线程空闲（loading 动画正常转、页面可交互），解析完成才弹确认框；worker 不可用（构造失败/加载失败）自动降级主线程解析
  - **交互反馈**：解析期经 provide/inject 状态在 grid 容器挂 desktop `v-loading`；replaceWorkbook 前「正在导入…」常驻提示（try/catch/finally 兜底，失败明确报错）；等首帧渲染完成再报「导入完成」（导入后立即点单元格/滚动不再撞上 vrender 渲染任务，实测 3~5s → 16ms）
  - **desktop message-confirm**：根元素补基础 `transition`——Vue transition-group 检测不到根过渡时 after-leave 同步触发，弹窗关闭动画被 onClosed 同步重活阻塞（点击后卡 1.6s 才关）

- 121918a: - `@veltra/sheet`：弹层型工具面板（填充/边框/字体色/字号/查找/导入/导出）改为 `UDropdown`
  锚点定位（Teleport 到 `#pop-container` + floating-ui）——面板左缘跟随触发按钮、自动翻转 /
  边界移位；工具栏滚动 / 窗口缩放时自动关闭（不再固定钉在工具栏右下角）
  - `@veltra/utils`：`getScrollParents` / `getNearestScrollParent` 将横向可滚动父级
    （`overflow-x` 容器）计入——弹层在横向滚动容器内能正确监听滚动并自动关闭
- c00bf59: 浮动图片：支持插入、叠层渲染、删除与 xlsx round-trip，便于在表格中锚定展示本地图片。锚点支持格内像素偏移（offsetX/offsetY），拖拽自由定位不吸附单元格；渲染宽高优先取图片自身 width/height，from→to 跨度仅作兜底。
- 7b75830: 行列插入/删除（Phase 7）：

  - `Sheet` / `SheetContext` 新增 `insertRows` / `insertCols` / `deleteRows` / `deleteCols`（可 undo/redo）
  - 数据、合并区、行高、公式引用（含跨表、`$` 绝对引用、引用被删转 `#REF!`）按 Excel 语义平移/裁剪
  - `Sheet.rows/cols` 表格尺寸随操作增长并随快照持久化；发 `structure-change` 事件
  - 工具栏 `structure` 组 + 单元格右键菜单提供插入/删除行/列入口；Grid 渲染行列数随模型联动
  - 插入行/插入列为弹层型工具：数量输入面板（默认 1、钳制 1-100、Enter 提交，一次插入 = 单 undo 单元）
  - `Sheet.ensureTableSize(rows, cols)`（`@internal`）：视图声明尺寸写入模型（扩张语义），
    修复插入点小于渲染 props 时 `max(props, sheet.rows)` 恒取 props、行/列数不增长的缺陷
  - 弹层修复（真实浏览器）：`openPopup` 改 `setTimeout` 宏任务打开（避免同次 click 冒泡
    `onWindowClick` 秒关面板）；popup 移入 `toolbar-wrap` 定位（避免被 `.u-sheet` overflow
    裁剪不可见）

- 4368035: 新增 `@veltra/sheet-core` 包，file-viewer Excel 预览迁移：

  - **@veltra/sheet-core（新包）**：框架无关表格核心——`core/`（数据模型 / 命令 / 公式 / IO）+
    `grid/`（VTable 适配层 SheetGrid / ImageLayer）自 `@veltra/sheet` 迁入；SheetGrid 新增
    `readonly` 模式（不挂编辑器、禁编辑回写 / 填充柄 / undo 快捷键 / 行列 resize / 图片拖动删除，
    保留选择 / 滚动 / 右键回调），供只读预览场景使用
  - **@veltra/sheet**：core/grid 迁至 sheet-core，`src/index.ts` 从其 re-export 白名单，
    公开 API 不变；peer 新增 `@veltra/sheet-core`，`@visactor/vtable(-editors)` 不再直接依赖
  - **@veltra/desktop**：file-viewer 的 Excel/CSV 预览从 `@cat-kit/excel` + 裸 `ListTable`
    迁移到 `@veltra/sheet-core`（readonly SheetGrid）——样式 / 合并单元格 / 行高 / 冻结 /
    公式计算保真；peer 移除 `@cat-kit/excel`、新增 `@veltra/sheet-core`，dependencies
    移除 `@visactor/vtable`；`sheetMaxRows` 不再硬裁模型（超限时提示条文案改为如实说明）

- 9aa6c0c: 文本样式系统（字体颜色 / 加粗斜体下划线删除线 / 字号 / 对齐 / 换行）：

  - `CellStyle` 扩展 `font` / `align`；样式池与 `mergeCellStyle` 支持逐字段合并（`{}` 清除该类）
  - 导入 xlsx 还原字体颜色等文本样式；导出反向映射
  - VTable 渲染映射 + wrap 行高按需估算（非全局 autoHeight）
  - 工具栏 text 组：B/I/U/S、对齐 ×6、换行、字体颜色/字号弹层（本阶段文字按钮）

- 637c2e2: 工具栏单行溢出滚动：窄容器下工具按钮不再 `flex-wrap` 换行（避免挤压 grid 高度），
  改为左右箭头步进导航 + 纵向滚轮转横滚（`use-toolbar-scroll`，对齐底部 tabs 溢出交互模式）。
- 9aa6c0c: 工具栏重构（图标化 / 分区 / 精简 / 导出合并）：

  - `@veltra/icons`：新增 sheet 工具栏缺口图标（bold/italic/underline/strikethrough/font-color/font-size/fill/border/merge-cells/unmerge-cells/wrap）
  - `@veltra/sheet`：内置工具重组为 history ｜ cell ｜ text ｜ edit ｜ file；全面图标 + UTip tooltip
  - 移除 structure/freeze 工具栏入口与 insert-cells-popup（行列插入删除/冻结改由右键菜单）
  - 导出合并为单 `export` 弹层（Excel / CSV）；playground 清理 demo 工具

### Patch Changes

- c00bf59: 浮动图按 Excel 两点锚定定位并支持拖动；导入直接打开文件选择并调换导入/导出图标；重绘换行图标，新增彩色字体颜色图标。

## 2.0.1

### Patch Changes

- cf7561e: 新增填充柄（公式 `$` 感知位移、数字/日期等差、其余 tile 复制）、行高拖拽调整与模型稀疏持久化（tab 切换重建还原，不进 undo）、默认 VTable 主题（白底 body、浅灰行号/列头、textOverflow clip）及单元格右键菜单（合并/取消合并，语义对齐内置工具）。

## 2.0.0

### Minor Changes

- 58f06c0: 新增自研公式引擎：tokenizer → Pratt parser → AST → evaluator，支持单元格/区域/跨表引用（含带引号表名）与可扩展函数注册表（内置 SUM / AVERAGE / MAX / MIN / COUNT / COUNTA / IF / AND / OR / NOT / ROUND / ABS / CONCATENATE）。工作簿级依赖图按拓扑序增量重算，循环引用检测为 `#CYCLE!` 且打破循环自动恢复；完整错误值体系（`#DIV/0!` / `#VALUE!` / `#NAME?` / `#REF!` / `#ERROR!` / `#CYCLE!`）。`=` 开头输入走 `SetCellFormulaCommand`，重算派生变更并入同一撤销单元；grid 层公式格显示计算值、编辑时显示公式原文。
- d28b0e7: 新增工具扩展机制与 `USheet` 组件。`registerTool()` 注册表支持分组、排序、`visible`/`disabled` 状态函数；第三方工具只能通过 `SheetContext` 门面操作（选区读写、命令执行、事件订阅），保证扩展不绕过命令系统、undo 全覆盖。内置 undo/redo（随历史状态置灰）与合并/取消合并工具。`USheet` 组件组合工具栏 + 表格 + 底部 sheet tabs，支持传入 `Workbook` 多表切换；`SheetGrid` 新增拖选区域同步（DRAG_SELECT_END → 模型选区）。
- 687f74d: 新增 Undo/Redo 命令系统：所有模型写操作（单元格读写、合并/取消合并）统一改造为命令执行，每个命令产出携带 before/after 差量补丁的 Mutation；`HistoryManager` 提供 undo/redo 栈、事务（一次批量变更 = 一个撤销单元）与 200 条容量上限。grid 层接入 `Cmd/Ctrl+Z`、`Cmd/Ctrl+Shift+Z`、`Ctrl+Y` 快捷键，新增 `history-change` 事件驱动按钮置灰。

### Patch Changes

- Updated dependencies [394ea96]
  - @veltra/styles@2.0.0
  - @veltra/utils@2.0.0
