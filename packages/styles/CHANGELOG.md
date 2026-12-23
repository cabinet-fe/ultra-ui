# @veltra/styles

## 2.9.0

### Patch Changes

- 70f26e3: 升级 `@cat-kit/core` 与 `@cat-kit/fe` peer 依赖范围至 `^1.3.0`。

## 2.8.6

### Patch Changes

- f037203: 变更桌面端、移动端、AI 与 Sheet 组件字号统一使用主题 `font-size-*` token，调整默认主题辅助字号 `font-size-assist` 档位为 `11px` / `12px` / `13px`，并使表单错误提示与 `UText` 预设随主题字号联动。

## 2.8.5

No changes in this release.

## 2.8.4

No changes in this release.

## 2.8.3

No changes in this release.

## 2.8.2

### Patch Changes

- f8077db: 实心按钮（`UButton`）按底色自动推导 `--u-color-on-primary`、各状态前景与悬停叠层对比度，避免浅色底色下文字辨识度不足；主题字体改为按字族与包路径按需加载。

## 2.8.1

### Patch Changes

- 5436368: 修正毛玻璃嵌套降级与主题表面派生：
  
  - `glass-surface` mixin 改为向直接子元素下发 `--u-glass-nested-filter` / `--u-glass-nested-bg`，嵌套的玻璃表面固定回落到页面顶层实底，不再依赖父容器类名逐条枚举；包含伪元素时跳过生成非法的 `::before > *` 选择器。
  - `Theme.bg` 新增可选 `surfaceAlpha.{top,middle}`（0-100）。开启毛玻璃时 `--u-bg-surface-*` 按该值把 `bg.color.*` 合成为半透明，关闭或降级时回落实底；`frostedAcrylicTheme` 的 `bg.color.top` / `middle` 恢复为实色并声明 68 / 46，`loadTheme` 关闭全局毛玻璃时表面与侧栏表面同步回落。
  - 新增不透明行态令牌 `--u-bg-color-row-stripe` / `--u-bg-color-row-hover`：基于 `bg.color.top` 沿 `hover` 方向按深浅系列限幅派生，主题半透明或不可解析时安全回退，避免表格固定列与半透明主题下透字。
  - `frostedAcrylicTheme` 边框调整为 `border.color` 0.1 / `border.mutedColor` 0.18：结构分隔更通透，表单控件描边保持清晰。

## 2.8.0

### Minor Changes

- 48ea403: 主题系统重构：保留 `lightTheme` / `darkTheme` 默认基座，新增 11 套带本地字体的主题，移除旧的非默认预设。
  
  - 新增浅色主题：`warmPaperTheme`、`milkySoftTheme`、`dopaminePopTheme`、`inkWashTheme`、`frostedAcrylicTheme`、`editorialBroadsheetTheme`。
  - 新增深色主题：`cinemaScopeTheme`、`techToyTheme`、`futureSciFiTheme`、`midnightVinylTheme`、`noirAtelierTheme`。
  - 移除 `irisTheme`、`celadonTheme`、`guochaoTheme`、`wildTheme`、`newspaperTheme`、`auroraTheme`、`midnightTheme`、`neonTheme`、`gildedTheme`、`metalTheme`；迁移时改用上面对应的新主题，或继续使用 `lightTheme` / `darkTheme` 派生。
  - `Theme` 新增 `font-family-display`、`font-family-label`、`font-weight-title`、`font-weight-body` 可选 token；`UIThemeOptions` 新增 `loadFonts`，`loadTheme` 应用主题时按需动态加载该主题字体，字体文件随 `@veltra/styles` 本地分发，不请求 CDN。
  - `UButton` 语义色按钮默认文字色改用 `--u-color-on-primary`，深色主题下的亮色 success / warning / danger / info 按钮自动使用深色前景；`UButton` / `UTag` / `USegment` 支持 `button.radius`、`tag.radius`、`segment.radius` 组件级覆盖。
  - `UCard`、`UDialog`、`UDrawer`、`UMessageConfirm` 标题与 `UText` 标题角色使用 `--u-font-family-display` / `--u-font-weight-title`，未声明时回落到原字体与 600 字重。

## 2.7.2

No changes in this release.

## 2.7.1

### Patch Changes

- 508de0c: 新增 `border-beam` 边框流光 mixin 与全局 `border-beam.css`，`UCard` 支持 `hoverBeam` 悬停流光。

## 2.7.0

### Patch Changes

- 2128e01: 修复毛玻璃在 lightningcss 1.33 压缩后丢失无前缀 `backdrop-filter`。
  
  `backdrop-filter` 与 `-webkit-backdrop-filter` 相邻时，lightningcss 会把「无前缀在前、前缀在后」当成重复属性，只保留后一条 `-webkit-`，导致 Chrome / Firefox 的毛玻璃全部失效。现将所有相邻对改为前缀在前、无前缀在后，并在 `bun run style:check` 中新增同规则内前缀声明顺序校验，防止新增组件再写反。

## 2.6.6

No changes in this release.

## 2.6.5

No changes in this release.

## 2.6.4

No changes in this release.

## 2.6.3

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

## 2.6.2

### Patch Changes

- 4ce19d7: 过渡与动画样式改为以 `.css` 说明符引入，消费方打包不再需要 sass 预处理器。
  
  `@veltra/styles` 新增 `@veltra/styles/*.css` 导出：`import '@veltra/styles/transitions/fade.css'` 在打包时解析到 `dist/*.css`；仓库内开发经 `sass` / `veltra-dev` 条件仍走 `src/*.scss` 源。`@veltra/desktop`、`@veltra/mobile`、`@veltra/ai` 的组件 `style.ts` 已随之改用 `.css`，宿主导入组件样式时不再被动要求安装 `sass`。
  
  旧写法在发布产物中会残留 `.scss` 说明符，需要宿主具备 sass：
  
  ```ts
  // 旧（在 @veltra/desktop 等包的 style.ts 中，宿主构建时被要求解析 scss）
  import '@veltra/styles/transitions/fade.scss'
  // 新
  import '@veltra/styles/transitions/fade.css'
  ```
  
  `@veltra/directives` 的 `sideEffects` 补齐 `src/**/style.ts` 与 `src/**/*.scss`，修复 `@veltra/directives/ripple/style.js` 等指令样式在宿主打包时被当作无副作用模块摇掉、水波纹无样式的问题。

## 2.6.1

No changes in this release.

## 2.6.0

### Minor Changes

- 9dda589: 预设主题默认开启轻毛玻璃：`bg.filter` 默认 `blur(12px) saturate(150%)`，`dialog`、`drawer`、`bottom-sheet`、`message-confirm`、`message` 等浮层改用半透明表面 + `backdrop-filter`，`--u-bg-surface-top` / `--u-bg-surface-middle` 随之转为 `rgba()`；关闭毛玻璃时回落为不透明实色。
  
  新增全局毛玻璃开关：`loadTheme` 第二参数支持 `boolean` 或 `{ transition?, glass? }`，`glass` 省略时沿用当前状态，并同步 `html[data-glass]`、导出只读响应式状态 `glassEnabled`。开关只改变渲染结果，不修改主题对象的 `bg.filter`。
  
  ```ts
  // 旧：第二参数只能控制过渡动画
  loadTheme(theme, false)
  // 新：传对象可同时控制过渡与毛玻璃
  loadTheme(theme, { transition: false, glass: false })
  ```
  
  `UTheme` 移除毛玻璃开关与 `toggleGlass` 事件（改由 `loadTheme` 的 `glass` 统一控制），毛玻璃分组仅在全局开启时显示模糊强度与饱和度两个滑块。
  
  新增 `UToolbar` 胶囊工具栏：`items` 支持 `'|'` 分隔线以及 `icon` / `label` / `tip` / `disabled`，`direction="vertical"` 时隐藏文字改用 Tooltip，`magnify` 开启 Dock 式指针邻近放大。
  
  移除 `UButtonGroup`（`@veltra/desktop` 不再导出该组件与 `<u-button-group>` 标签）：
  
  ```vue
  <!-- 旧 -->
  <u-button-group v-slot="{ props }" size="small">
    <u-button v-bind="props">剪切</u-button>
    <u-button v-bind="props">复制</u-button>
  </u-button-group>
  
  <!-- 新：图标 / 图文工具组用 UToolbar，并列常规按钮用 USpace -->
  <u-toolbar :items="items" size="small" />
  ```
  
  修复默认灰底按钮的悬停样式覆盖语义色按钮（`type="primary"` 等）hover 底色的问题；默认按钮背景改由 `color.default` 派生，`iris` 主题保留纯白并单独覆盖悬停色。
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

## 2.5.0

### Minor Changes

- 5d195a4: 补充 Alert 主题变量，`UPalette` 新增 `change` 事件，并优化 `UTimeline`、`USegmented`（移除分段滑块 DOM）、`USteps`（已完成圆点按主题系列区分填充）、`UDescriptions`、`UFormItem` 与 `UMessageConfirm` 的样式与布局。
- 5d195a4: 新增毛玻璃表面样式与主题切换过渡支持：配置 `bg.filter.blur` 时面板与浮层组件自动应用毛玻璃效果，`loadTheme` 等主题切换支持过渡动画。

## 2.4.0

No changes in this release.

## 2.3.0

No changes in this release.

## 2.2.0

### Minor Changes

- 58a1e35: 新增 `irisTheme`、`auroraTheme`、`celadonTheme`、`gildedTheme` 主题预设，移除 `heroTheme`、`glassTheme`、`xuanzhiTheme`、`xuanmoTheme`，并调整 `neonTheme` 浮雕阴影与 `.u-shine` 动画循环。

## 2.1.0

### Minor Changes

- f999744: 新增 `guochaoTheme`、`wildTheme`、`newspaperTheme`、`xuanmoTheme`、`metalTheme` 五个预设主题，预设总数增至 12 个。
- f999744: 移除 `oceanTheme` 与 `sakuraTheme` 预设主题：仍在使用时改为导入其余预设主题，或基于现有预设经 `loadTheme` 派生自定义主题。

## 2.0.1

### Patch Changes

- 068285d: 2.0.0 版本号已被 2026-05-08 的历史发布占用（npm 版本号不可复用），本节改动实际以 **2.0.1** 发布。
  
  古风主题更名「宣纸」（相对 1.x 为破坏性变更）：导出 `ancientTheme` → `xuanzhiTheme`，preset 文件 `ancient.ts` → `xuanzhi.ts`。迁移方式：代码里引用 `ancientTheme` 的地方改为 `xuanzhiTheme`：
  
  ```ts
  // 旧
  import { ancientTheme } from '@veltra/styles'
  // 新
  import { xuanzhiTheme } from '@veltra/styles'
  ```
  
  主题配色不变（松烟绿 + 宣纸底），仅名字调整；与 `sakura` 等命名惯例对齐采用拼音 `xuanzhi`。

## 2.0.0

2026-05-08 的历史发布，版本号已被该次发布占用；该版本内容对应仓库早期状态，与 2.0.x 当前内容不一致，请使用 2.0.1 及以上版本。

## 1.16.1

### Patch Changes

- d641043: 放缓入场缓动曲线，恢复 150ms 级微交互的可感知过程。
  
  - 主题 `transition.easeOut` 由 `cubic-bezier(0.23, 1, 0.32, 1)` 改为 `cubic-bezier(0.33, 1, 0.68, 1)`。原曲线在 15ms 就走完 40%、75ms 走完 97%，150ms 级的过渡几乎是一帧闪出；新曲线前段仍快，但整个过程可见。
  - `fade-scale`、`slide-down` / `slide-up`、`zoom-in` 系列、`UTag`、`UMTag`、`UTip`、AI 对话面板与 `UDialog` 最大化翻转里写死的同一条曲线同步替换，避免主题 token 与局部硬编码分叉。
  - `UScroll` 滚动条出现/隐藏时长由 `fast`（0.15s）改为 `normal`（0.25s）；悬停变宽保持 `fast`，但曲线随主题更新，不再瞬移。

## 1.16.0

No changes in this release.

## 1.15.8

No changes in this release.

## 1.15.7

No changes in this release.

## 1.15.6

No changes in this release.

## 1.15.5

No changes in this release.

## 1.15.4

No changes in this release.

## 1.15.3

No changes in this release.

## 1.15.2

No changes in this release.

## 1.15.1

### Patch Changes

- c074418: - `slide-down` / `slide-up` 与 `zoom-in` 系列离场比入场更快（slide 离场 0.15s、zoom-in 离场 0.12s），高频开合更干脆。
  - `zoom-in` 系列缩放起点由 `0.8` 收敛到 `0.9`；`spring` 起点由 `0` 收敛到 `0.9` 并带透明度，出场目标由归零改为 `0.96`，不再从零放大。
  - `spring` 在系统开启「减弱动态效果」时只保留透明度过渡，不再缩放。

## 1.15.0

### Minor Changes

- 1e13ae3: 变更进出场动效，高频控件不再从零放大，共享过渡去掉过冲。
  
  - 复选框、单选框、输入框、多行文本和各类选择器的勾选或弹出不再使用 `zoom-in`。
  - `UTag` 出现时从 `scale(0.96)` 淡入，不再从 0 放大。
  - `fade-scale` 进入从 `scale 0.96`、离开到 `scale 0.98`，时长 200ms / 160ms，曲线改为 `cubic-bezier(0.23, 1, 0.32, 1)`。`slide-down` / `slide-up` 与 `zoom-in` 系列使用同一条曲线。主题 `easeOut` 同步为这条曲线。
  - `UDialog` 最大化改为 transform，不再动画宽高。`UDrawer` 离开使用同一条 ease-out。
  - `USegment` 选中滑块跟随选项滑动。`UTabs` 指示条跟随当前标签，标签内容不再交叉淡入淡出。
  - 导航子菜单展开可被中途打断。滚动条只动画 `transform` 与 `opacity`。表单错误提示不再回弹。`UTip` 从触发点缩放出现。
  - `prefers-reduced-motion: reduce` 时，`fade-scale`、`slide`、`zoom-in`、消息、通知和 AI 对话只保留透明度。

## 1.14.1

No changes in this release.

## 1.14.0

### Minor Changes

- d43644d: 主题新增容器级菜单深浅变体与菜单表面装饰 token：
  
  - `loadTheme` 额外注入 `html[data-theme] [data-nav-variant='dark'|'light']` 规则：同一主题下任意子树加 `data-nav-variant` 即可切换菜单深浅，无需重建主题；同时写入 `html[data-nav-surface]`（当前默认变体的实际底色色调）。
  - 主题 `nav.variants[variant]` 可为深/浅两个菜单变体分别定制外观，未声明的变体回落到内置「主题系列 × 变体」token；`nav` 顶层键仍对所有变体生效。预设的个性侧栏色（古风/樱花/海盐的深墨侧栏）改为按变体声明，切换变体不再串色。
  - 新增 `UITheme#withNavVariant()`、`UITheme#navSidebarColors()`（解析出具体色值，供主题选择器预览）以及 `navSurfaceTone()`、`navSurfaceTokens()`。
  - 新增 `--u-nav-surface-*` 表面装饰 token（叠层渐变、分隔描边、chip 底色/描边/悬浮、品牌标记环、选中态渐变/描边/强调条、滚动条），按菜单实际底色色调给出配套值，应用壳无需再写 `[data-theme]` 分支。
  - 修正菜单选中态对比度：深色系列的浅色菜单选中文字改为白色；浅色系列的浅色菜单选中文字加深为 `primary-dark-3`。

## 1.13.3

No changes in this release.

## 1.13.2

No changes in this release.

## 1.13.1

No changes in this release.

## 1.13.0

### Minor Changes

- c112768: feat(desktop): UEmpty 新增 `block` 属性撑满父容器并水平垂直居中；UTable `#empty` 插槽内置居中（自定义插槽内容不再需要自备居中容器）；UDrawer 新增 `size` 属性（左右方向为宽度、上下方向为高度，数字按 px）并默认走 `--u-drawer-size` 主题 token，默认插槽内容改由 `u-drawer__body` 容器承载并自带留白与滚动

## 1.12.1

No changes in this release.

## 1.12.0

No changes in this release.

## 1.11.0

### Patch Changes

- d32074a: isHexColor 接受 3 位 hex，修复预设主题漏掉 alpha token 推导

## 1.10.0

No changes in this release.

## 1.9.2

No changes in this release.

## 1.9.1

No changes in this release.

## 1.9.0

No changes in this release.

## 1.8.5

No changes in this release.

## 1.8.4

No changes in this release.

## 1.8.3

No changes in this release.

## 1.8.2

No changes in this release.

## 1.8.1

No changes in this release.

## 1.8.0

No changes in this release.

## 1.7.19

No changes in this release.

## 1.7.18

No changes in this release.

## 1.7.17

No changes in this release.

## 1.7.16

### Patch Changes

- a7fce56: - 表单（Form）与表格编辑器（TableEditor）：校验失败的输入类控件聚焦光晕统一转红，新增 `--u-focus-ring-danger` 组件 token（亮色取 `--u-color-danger-a-28`、暗色 `-a-35`，几何与 `--u-focus-ring` 一致）
  - 错误态下描边恒为 danger 色：显式压住控件 `:hover` 的 primary 描边（原按源序分胜负，悬浮错误控件时描边会回蓝）
  - 按钮（Button）：带有 type 的 text 变体支持波纹效果

## 1.7.15

No changes in this release.

## 1.7.14

No changes in this release.

## 1.7.13

No changes in this release.

## 1.7.12

No changes in this release.

## 1.7.11

No changes in this release.

## 1.7.10

No changes in this release.

## 1.7.9

No changes in this release.

## 1.7.8

## 1.7.7

## 1.7.6

## 1.7.5

## 1.7.4

### Patch Changes

- 3501e45: 修复 Select 等组件样式变量绑定错误与非标 Token：
  - Select / AutoComplete / Contextmenu 修复选项误绑 `--u-nav-*` 侧栏变量的问题，补充对应组件级外观 token 并适配明暗对比度
  - 纠正 Card / DualNav / Breadcrumb / ProgressNodes / ConditionEditor / ExpressionEditor / RichTextEditor 等多处非标与缺失 token 引用
  - 统一修正 `text-color, secondary` 为规范 token `text-color, second`

## 1.7.3

### Patch Changes

- 5548294: 适配 `@cat-kit/core` 1.2：用 `copy()` 替代已移除的 `o().copy()`，peer 最低版本提升至 1.2.1。

## 1.7.2

## 1.7.1

### Patch Changes

- fbf06a5: nav 系列支持深/浅侧栏变体：`navSidebarTokens` 按主题 `nav.variant`（默认 dark）注入外观 token，nav / dual-nav / group-nav 样式改为消费 `--u-nav-*` 变量

## 1.7.0

### Minor Changes

- fa9d1bc: 主题体系重构为主题系列（breaking）：
  
  - 预设主题不再成对提供明暗变体，改为按「浅色系 / 深色系」组织：浅色系含 `lightTheme`、`heroTheme`、`ancientTheme`；深色系含 `darkTheme`、`glassTheme`。
  - 移除 `shadcnLightTheme` / `shadcnDarkTheme`（shadcn 主题整体下线）、`heroDarkTheme`、`glassLightTheme`；`heroLightTheme` → `heroTheme`、`glassDarkTheme` → `glassTheme`、`ancientLightTheme` → `ancientTheme`。
  - `UITheme` 新增 `series: 'light' | 'dark'`；`render()` 按系列注入组件级 token 并把 `html[data-theme]` 置为对应系列——修复了深色预设经 `loadTheme` 单主题注入时错配亮色组件 token 的问题。
  - 移除 `UITheme.injectBuiltInThemes` 与 `setTheme`（含 `@veltra/styles/theme` 的 `setTheme` 导出）；明暗由所选主题的系列决定。`theme.new(partial, { series })` 派生时可切换系列。
  - `glassTheme` 显式补齐 `--u-kbd-*` / `--u-batch-edit-form-header-bg` token（rgba 背景无法自动推导混合色）。
  - `UTheme` 编辑器组件适配 `series`：编辑/切换预设时保持组件 token 与主题系列一致。

## 1.6.6

## 1.6.5

## 1.6.4

## 1.6.3

## 1.6.2

## 1.6.1

## 1.6.0

## 1.5.0

## 1.4.0

### Patch Changes

- 394ea96: UCollapse 视觉改为边框卡片风格（对齐 AI tool-call），默认展开图标改为 ArrowDown 并旋转 180°；移除 collapse 专用 mix/theme token。`UCollapseItem` 支持独立 `v-model`；`UAiChat` tool-call 卡片直接复用独立 `UCollapseItem`，去掉重复的卡片壳与 chevron 样式。
  - @veltra/utils@1.4.0
  - @veltra/compositions@1.4.0

## 1.3.10

### Patch Changes

- 6308e5b: normalize 重置样式同步移除 `ol` 的默认 padding 与 list-style，与 `ul` 保持一致。
  - @veltra/utils@1.3.10
  - @veltra/compositions@1.3.10

## 1.3.9

### Patch Changes

- b7fe083: useDnD 易用性增强：排序/跨容器转移结果自动写回数据，无需手动 `onSort` splice。`values` 新增支持响应式数组（原地 splice 写回，非响应式纯数组由内部副本持有并同步原数组）、getter / 只读 computed；新增 `filter` 选项支持只对数据的可见子集排序并自动合并回原数组（未命中项保持相对顺序）；新增 `parent` 选项支持动态容器（元素出现/替换/移除时自动初始化/重建/销毁）；新增 `onReorder` 回调用于只读数据源写回。

  新增 `ancientLightTheme` 古风主题 preset。

- Updated dependencies [b7fe083]
  - @veltra/compositions@1.3.9
  - @veltra/utils@1.3.9

## 1.3.8

### Patch Changes

- @veltra/utils@1.3.8
- @veltra/compositions@1.3.8

## 1.3.7

### Patch Changes

- afd1656: 将 normalize 中 `list-style: none` 从独立 `li` 规则合并到 `ul`
  - @veltra/utils@1.3.7
  - @veltra/compositions@1.3.7

## 1.3.6

### Patch Changes

- @veltra/utils@1.3.6
- @veltra/compositions@1.3.6

## 1.3.5

### Patch Changes

- @veltra/utils@1.3.5
- @veltra/compositions@1.3.5

## 1.3.4

### Patch Changes

- Updated dependencies [b9e0bd1]
  - @veltra/compositions@1.3.4
  - @veltra/utils@1.3.4

## 1.3.3

### Patch Changes

- @veltra/utils@1.3.3
- @veltra/compositions@1.3.3

## 1.3.2

### Patch Changes

- @veltra/utils@1.3.2
- @veltra/compositions@1.3.2

## 1.3.1

### Patch Changes

- f6c2fc6: 优化默认主题视觉细节：圆角阶梯从 4/6/8 调整为 6/8/12（对齐 Tailwind rounded-md/lg/xl）；卡片内边距收紧为 8/12/16 并使用 12px 圆角（新增 `--u-card-radius` token）；区分结构边框与控件描边（light 控件描边加深为 `#d4d4d8`，dark 整体提亮），修复 hero 主题 muted 边框透明、glass 主题亮色边框不可见的问题；焦点环统一使用 `--u-focus-ring` token（breadcrumb、condition-editor、rich-text-editor），并修复 button plain/text 变体覆盖焦点环的层叠问题。
  - @veltra/utils@1.3.1
  - @veltra/compositions@1.3.1

## 1.3.0

### Minor Changes

- db6c574: 设计系统默认视觉焕新与暗色修复

  - 默认 light/dark 主题重新调色：中性冷灰阶 + 精制语义色；暗色阴影由白色系改为黑色系
  - 新增阴影分级 token（`--u-shadow-sm` / `--u-shadow-lg`）、动效 token（`--u-transition-fast/normal/slow`、`--u-transition-ease(-out)`）、统一焦点环 `--u-focus-ring` 与卡片内边距 `--u-card-padding-*`
  - 按钮默认圆角由胶囊（9999px）改为 radius token；卡片默认 16px 内边距 + 细边框 + 柔和阴影；输入框水平内边距加大并补焦点环
  - checkbox/radio/switch 原生输入改为视觉隐藏但可聚焦，核心控件统一补齐键盘 `:focus-visible` 指示；slider thumb 可聚焦并补 hover
  - 浮层（dialog/drawer/dropdown/notification/tip/message 等）阴影统一迁移到 `--u-shadow-lg`
  - 修复暗色破版点：text/tabs/nav/group-nav/contextmenu/scroll/code-editor 等硬编码颜色改为 token 派生；组件级 token（nav、table）去硬编码以跟随自定义主题
  - 修复 rich-text-editor 无效的 `rgba(var)` focus ring 声明；修复非 hex 主题值（rgba）生成 `NaN` CSS 变量声明的问题

### Patch Changes

- @veltra/utils@1.3.0
- @veltra/compositions@1.3.0

## 1.2.34

### Patch Changes

- @veltra/utils@1.2.34
- @veltra/compositions@1.2.34

## 1.2.33

### Patch Changes

- @veltra/utils@1.2.33
- @veltra/compositions@1.2.33

## 1.2.32

### Patch Changes

- @veltra/utils@1.2.32
- @veltra/compositions@1.2.32

## 1.2.31

### Patch Changes

- @veltra/utils@1.2.31
- @veltra/compositions@1.2.31

## 1.2.30

### Patch Changes

- @veltra/utils@1.2.30
- @veltra/compositions@1.2.30

## 1.2.29

### Patch Changes

- @veltra/utils@1.2.29
- @veltra/compositions@1.2.29

## 1.2.28

### Patch Changes

- @veltra/utils@1.2.28
- @veltra/compositions@1.2.28

## 1.2.27

### Patch Changes

- @veltra/utils@1.2.27
- @veltra/compositions@1.2.27

## 1.2.26

### Patch Changes

- @veltra/utils@1.2.26
- @veltra/compositions@1.2.26

## 1.2.25

### Patch Changes

- Updated dependencies [e6a0721]
  - @veltra/utils@1.2.25
  - @veltra/compositions@1.2.25

## 1.2.24

### Patch Changes

- @veltra/utils@1.2.24
- @veltra/compositions@1.2.24

## 1.2.23

### Patch Changes

- @veltra/utils@1.2.23
- @veltra/compositions@1.2.23

## 1.2.22

### Patch Changes

- @veltra/utils@1.2.22
- @veltra/compositions@1.2.22

## 1.2.21

### Patch Changes

- @veltra/utils@1.2.21
- @veltra/compositions@1.2.21

## 1.2.20

### Patch Changes

- @veltra/utils@1.2.20
- @veltra/compositions@1.2.20

## 1.2.19

### Patch Changes

- @veltra/utils@1.2.19
- @veltra/compositions@1.2.19

## 1.2.18

### Patch Changes

- @veltra/utils@1.2.18
- @veltra/compositions@1.2.18

## 1.2.17

### Patch Changes

- @veltra/utils@1.2.17
- @veltra/compositions@1.2.17

## 1.2.16

### Patch Changes

- @veltra/utils@1.2.16
- @veltra/compositions@1.2.16

## 1.2.15

### Patch Changes

- @veltra/utils@1.2.15
- @veltra/compositions@1.2.15

## 1.2.14

### Patch Changes

- 457b117: 从 @veltra/styles/theme 导出主题工具函数（HEXToRGB、mixColor、defineBySize、cssVar）
  - @veltra/utils@1.2.14
  - @veltra/compositions@1.2.14

## 1.2.13

### Patch Changes

- @veltra/utils@1.2.13
- @veltra/compositions@1.2.13

## 1.2.12

### Patch Changes

- @veltra/utils@1.2.12
- @veltra/compositions@1.2.12

## 1.2.11

### Patch Changes

- @veltra/utils@1.2.11
- @veltra/compositions@1.2.11

## 1.2.10

### Patch Changes

- @veltra/utils@1.2.10
- @veltra/compositions@1.2.10

## 1.2.9

### Patch Changes

- @veltra/utils@1.2.9
- @veltra/compositions@1.2.9

## 1.2.8

### Patch Changes

- @veltra/utils@1.2.8
- @veltra/compositions@1.2.8

## 1.2.7

### Patch Changes

- @veltra/utils@1.2.7
- @veltra/compositions@1.2.7

## 1.2.6

### Patch Changes

- @veltra/utils@1.2.6
- @veltra/compositions@1.2.6

## 1.2.5

### Patch Changes

- @veltra/utils@1.2.5
- @veltra/compositions@1.2.5

## 1.2.4

### Patch Changes

- @veltra/utils@1.2.4
- @veltra/compositions@1.2.4

## 1.2.3

### Patch Changes

- @veltra/utils@1.2.3
- @veltra/compositions@1.2.3

## 1.2.2

### Patch Changes

- @veltra/utils@1.2.2
- @veltra/compositions@1.2.2

## 1.2.1

### Patch Changes

- Updated dependencies [acadad3]
  - @veltra/utils@1.2.1
  - @veltra/compositions@1.2.1

## 1.2.0

### Patch Changes

- Updated dependencies [a9b9eff]
  - @veltra/utils@1.2.0
  - @veltra/compositions@1.2.0

## 1.1.36

### Patch Changes

- @veltra/utils@1.1.36
- @veltra/compositions@1.1.36

## 1.1.35

### Patch Changes

- 08fc992: Dialog: 新增 `transition` 属性支持自定义过渡动画，默认使用 `fade-scale`（macOS 风格平滑缩放），清理未使用的模板引用；新增 `fade-scale` 过渡样式。
  - @veltra/utils@1.1.35
  - @veltra/compositions@1.1.35

## 1.1.34

### Patch Changes

- @veltra/utils@1.1.34
- @veltra/compositions@1.1.34

## 1.1.33

### Patch Changes

- @veltra/utils@1.1.33
- @veltra/compositions@1.1.33

## 1.1.32

### Patch Changes

- @veltra/utils@1.1.32
- @veltra/compositions@1.1.32

## 1.1.31

### Patch Changes

- @veltra/utils@1.1.31
- @veltra/compositions@1.1.31

## 1.1.30

### Patch Changes

- @veltra/utils@1.1.30
- @veltra/compositions@1.1.30

## 1.1.29

### Patch Changes

- @veltra/utils@1.1.29
- @veltra/compositions@1.1.29

## 1.1.28

### Patch Changes

- @veltra/utils@1.1.28
- @veltra/compositions@1.1.28

## 1.1.27

### Patch Changes

- @veltra/utils@1.1.27
- @veltra/compositions@1.1.27

## 1.1.26

### Patch Changes

- 7ef551a: 重构 SCSS 模块中 $namespace 变量的定义位置，将其从 \_vars.scss 移至 \_functions.scss 和 \_mixins.scss，消除潜在的循环依赖问题
  - @veltra/utils@1.1.26
  - @veltra/compositions@1.1.26

## 1.1.25

### Patch Changes

- @veltra/utils@1.1.25
- @veltra/compositions@1.1.25

## 1.1.24

### Patch Changes

- 767edb6: 修正 `sideEffects` 声明，避免 normalize/transitions 等按需样式在打包时被 tree-shake 掉。
  - @veltra/utils@1.1.24
  - @veltra/compositions@1.1.24

## 1.1.23

### Patch Changes

- @veltra/utils@1.1.23
- @veltra/compositions@1.1.23

## 1.1.22

### Patch Changes

- @veltra/utils@1.1.22
- @veltra/compositions@1.1.22

## 1.1.21

### Patch Changes

- @veltra/utils@1.1.21
- @veltra/compositions@1.1.21

## 1.1.20

### Patch Changes

- @veltra/utils@1.1.20
- @veltra/compositions@1.1.20

## 1.1.19

### Patch Changes

- e63faf1: normalize 为 ul、li 补充 box-sizing: border-box
  - @veltra/utils@1.1.19
  - @veltra/compositions@1.1.19

## 1.1.18

### Patch Changes

- 503ad2b: 重构条件编辑器数据模型与求值机制；@cat-kit/\* 依赖结构调整为 peerDependencies；各类构建配置与类型修复
- Updated dependencies [503ad2b]
  - @veltra/utils@1.1.18
  - @veltra/compositions@1.1.18

## 1.1.17

### Patch Changes

- 5bd35b3: 修复 tsdown 构建入口路径，将 anime 替换为 transitions 和 normalize
  - @veltra/utils@1.1.17
  - @veltra/compositions@1.1.17

## 1.1.16

### Patch Changes

- ab50e27: 移除 `theme` 子路径中不再推荐对外使用的 `component-css-vars` 重导出；修正 `anime` → `transitions` 引用路径
  - @veltra/utils@1.1.16
  - @veltra/compositions@1.1.16

## 1.1.15

### Patch Changes

- @veltra/utils@1.1.15
- @veltra/compositions@1.1.15

## 1.1.14

### Patch Changes

- @veltra/utils@1.1.14
- @veltra/compositions@1.1.14

## 1.1.13

### Patch Changes

- @veltra/utils@1.1.13
- @veltra/compositions@1.1.13

## 1.1.12

### Patch Changes

- df8bd87: 修复 Collapse 标题颜色引用错误，改用组件级 CSS 变量；修正字号令牌引用
  - @veltra/utils@1.1.12
  - @veltra/compositions@1.1.12

## 1.1.11

### Patch Changes

- @veltra/utils@1.1.11
- @veltra/compositions@1.1.11

## 1.1.10

### Patch Changes

- @veltra/utils@1.1.10
- @veltra/compositions@1.1.10

## 1.1.9

### Patch Changes

- ca68f74: chore: republish all packages since 1.1.8 was not published
- Updated dependencies [ca68f74]
  - @veltra/utils@1.1.9
  - @veltra/compositions@1.1.9

## 1.1.8

### Patch Changes

- @veltra/utils@1.1.8
- @veltra/compositions@1.1.8

## 1.1.7

### Patch Changes

- cc1d822: 优化基础主题配置与组件样式细节，增加并优化按钮、树形控件、级联选择器、表达式编辑器芯片、分页器、标签等组件在亮色/暗色及 Shadcn 主题下的样式表现与 CSS 变量定制支持。
  - @veltra/utils@1.1.7
  - @veltra/compositions@1.1.7

## 1.1.6

### Patch Changes

- @veltra/utils@1.1.6
- @veltra/compositions@1.1.6

## 1.1.5

### Patch Changes

- Updated dependencies [14c03c0]
  - @veltra/compositions@1.1.5
  - @veltra/utils@1.1.5

## 1.1.4

### Patch Changes

- @veltra/utils@1.1.4
- @veltra/compositions@1.1.4

## 1.1.3

### Patch Changes

- Updated dependencies
  - @veltra/utils@1.1.3
  - @veltra/compositions@1.1.3

## 1.1.2

### Patch Changes

- ef0ef2d: Refine shared expand transitions and related component/theme behavior.
- Updated dependencies [ef0ef2d]
  - @veltra/utils@1.1.2
  - @veltra/compositions@1.1.2

## 1.1.1

### Patch Changes

- a9e4a86: 修复 `@veltra/styles` 构建产物导出路径，将 `import` 与 `default` 条件正确指向 `dist/` 目录；新增 `normalize.ts` 与 `anime/index.ts` 入口文件以支持独立导入；更新 `tsdown.config.ts` 构建入口。
  - @veltra/utils@1.1.1
  - @veltra/compositions@1.1.1

## 1.1.0

### Minor Changes

- dad6fef: refactor: replace hardcoded backdrop-filter with bg-filter CSS variable across components; add `is-not` SCSS mixin for cleaner disabled state selectors; improve input clearable/suffix interaction; add number-input clearable support; fix badge type safety; fix palette clear alpha bug; fix select displayed value; fix progress-nodes border color token; adjust hero/shadcn/glass themes

### Patch Changes

- @veltra/utils@1.1.0
- @veltra/compositions@1.1.0

## 1.0.15

### Patch Changes

- @veltra/utils@1.0.15
- @veltra/compositions@1.0.15

## 1.0.14

### Patch Changes

- 3da006a: - desktop: 重写 expression-editor，移除 lexical 依赖；batch-edit 合并精简实现
  - desktop: action / cascade / code-editor / dialog / layout / number-input / table / tree 体验与样式细节优化
  - icons: 新增 dot 图标
  - styles: 调整 spring 动效曲线
  - compositions: 精简 use-drag 内部实现
- Updated dependencies [3da006a]
  - @veltra/compositions@1.0.14
  - @veltra/utils@1.0.14

## 1.0.13

### Patch Changes

- @veltra/utils@1.0.13
- @veltra/compositions@1.0.13

## 1.0.12

### Patch Changes

- @veltra/utils@1.0.12
- @veltra/compositions@1.0.12

## 1.0.11

### Patch Changes

- @veltra/utils@1.0.11
- @veltra/compositions@1.0.11

## 1.0.10

### Patch Changes

- f1bce93: 修复样式导入入口副作用丢失的问题
  - @veltra/utils@1.0.10
  - @veltra/compositions@1.0.10

## 1.0.9

### Patch Changes

- 81dbe41: 重构 use-lock -> use-user-action, 更加符合直觉
- 组件优化
- Updated dependencies
- Updated dependencies [81dbe41]
- Updated dependencies
  - @veltra/compositions@1.0.9
  - @veltra/utils@1.0.9

## 1.0.8

### Patch Changes

- f758a81: 修复样式问题
- Updated dependencies [f758a81]
  - @veltra/compositions@1.0.8
  - @veltra/utils@1.0.8

## 1.0.7

### Patch Changes

- a91e7a8: 新增面包屑组件
- Updated dependencies [a91e7a8]
  - @veltra/compositions@1.0.7
  - @veltra/utils@1.0.7

## 1.0.6

### Patch Changes

- ab2d8e6: 新增一个 vite 包
- Updated dependencies [ab2d8e6]
  - @veltra/compositions@1.0.6
  - @veltra/utils@1.0.6

## 1.0.5

### Patch Changes

- @veltra/utils@1.0.5
- @veltra/compositions@1.0.5

## 1.0.4

### Patch Changes

- Updated dependencies
  - @veltra/utils@1.0.4
  - @veltra/compositions@1.0.4

## 1.0.3

### Patch Changes

- Fix published package manifests to strip `exports.development` conditions from npm tarballs during release.
- Updated dependencies
  - @veltra/utils@1.0.3
  - @veltra/compositions@1.0.3

## 1.0.2

### Patch Changes

- 修复发布流程，确保发布到 npm 的内部包依赖不会保留 `workspace:*`，而是展开为对应版本号。
- Updated dependencies
  - @veltra/utils@1.0.2
  - @veltra/compositions@1.0.2

## 1.0.1

### Patch Changes

- @veltra/utils@1.0.1
- @veltra/compositions@1.0.1
