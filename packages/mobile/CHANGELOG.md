# @veltra/mobile

## 1.5.12

### Patch Changes

- 70f26e3: 升级 `@cat-kit/core` 与 `@cat-kit/fe` peer 依赖范围至 `^1.3.0`。

## 1.5.11

### Patch Changes

- f037203: 修复开启毛玻璃主题后 `UDrawer`、`UDialog`、`UMessage`、`UMessageConfirm` 及移动端底部弹层在进出过渡或拖拽瞬间出现背景模糊突兀跳变的问题。
- f037203: 变更桌面端、移动端、AI 与 Sheet 组件字号统一使用主题 `font-size-*` token，调整默认主题辅助字号 `font-size-assist` 档位为 `11px` / `12px` / `13px`，并使表单错误提示与 `UText` 预设随主题字号联动。

## 1.5.10

### Patch Changes

- 5436368: 表格与组件状态底色改用主题派生值：
  
  - `UTable` 数据区固定使用不透明实底，斑马纹 / 悬停行改用 `--u-bg-color-row-stripe` / `--u-bg-color-row-hover`，固定列与表脚滚动不再透字；斑马纹并入 4-bit 行修饰查找表，树形模式按展平可见行序取奇偶。
  - `UCard` 的玻璃嵌套回落交由 `glass-surface` mixin 下发的继承变量处理，`UDialog` / `UDrawer` / `UDropdown` / `UTip` 内的卡片与移动端各层级表现一致。
  - `UButton` / `USwitch` 的悬停覆盖层、`USteps` 完成态图标底色改为基于主题色的半透明派生，深色主题不再写死白色叠层。
  - 修复 `UContextMenu` 展开项悬停背景回退到未定义变量的情况，改用 `--u-bg-color-option-hover`。
  - 内部状态变量统一为 `--<component>-*` 命名，去掉下划线前缀。

## 1.5.9

### Patch Changes

- 758522a: 修复 `message` 提示在离场动画期间文字重新折行的问题：长文案在「显示中」与「离场动画中」的折行位置不同，离场时第一行会多排约 2 个字。
  
  离场时 `position: absolute` 会把 `max-width: 100%` 的参照盒子从容器 content box 换成 padding box，容器原有横向内边距让可排版宽度多出 2 倍留白。现在两侧留白改由消息自身的 margin 承担，离场态另补回这 2 倍留白，两种状态折行一致。`prefers-reduced-motion` 下同样生效。

## 1.5.8

### Patch Changes

- 42c08ca: `UPasswordInput` 改为原生密码框，系统自动填充与密码管理器（iCloud 钥匙串、Google 密码管理器、Bitwarden 等）可以识别并填充。
  
  此前内部 `<input>` 固定为 `type="text"` + `autocomplete="off"`，靠往输入框里写入 `●` 字符再反推真实密码来遮蔽：系统与密码管理器认不出密码框，即使被整值写入，反推出的值也是错的。现在内部 `<input>` 是原生 `type="password"`，遮蔽由系统完成，明文切换按钮只改 `type`，`modelValue` 始终是真实密码。
  
  - 新增 `autocomplete` 属性，默认 `'current-password'`（登录场景）；注册 / 改密页传 `'new-password'`，API 密钥等非登录凭据传 `'off'`。
  - `UInput` 新增 `type`（`'text' | 'password'`，默认 `'text'`）与 `autocomplete`（默认 `'off'`，与此前写死的行为一致）两个属性。登录页的账号框传 `autocomplete="username"`，并与密码框放进同一个 `UForm`，才会成对填充。
  - 只读态（含 `UForm` 整表只读）下密码仍按 `●` 掩码输出；`UInput` 传 `type="password"` 时只读态同样掩码。
  - 系统自动填充后，输入框的底色与文字色与未填充时保持一致。
  
  迁移：此前依赖「密码框不会被自动填充」的用法改传 `autocomplete="off"`。`PasswordInputProps` 不再包含 `type`。

## 1.5.7

### Patch Changes

- 4e1f461: 修复 `UForm` 只读时，`UCheckboxGroup` 显式传 `readonly=false` 无法解锁内部复选框。
  
  此前 `UCheckboxGroup` 自身能识别 `readonly=false`，但内部的 `UCheckbox` 越级继承了 `UForm` 的 `readonly`，点击被拦截、勾选不上。现在内部复选框以 `UCheckboxGroup` 自身的只读状态为准。
- 4e1f461: `UFormItem` 根节点新增 `is-readonly` 状态类，只读时的 label 次级色从 `.um-form.is-readonly` 下沉到 `.um-form-item.is-readonly`，只在表单项自身只读时生效。
  
  由此支持「整表只读、局部字段可编辑」：`UForm` 保持 `readonly`，只给可编辑的字段传 `:readonly="false"`，该字段的 label 恢复主文字色并保留行内错误提示位。

## 1.5.6

### Patch Changes

- 5e14403: `UProgress` 条形进度文本改为固定居中于轨道：填充段内为白色、轨道段为正文色，进度很小时文本不再被填充条裁掉。

## 1.5.5

### Patch Changes

- 2128e01: 修复毛玻璃在 lightningcss 1.33 压缩后丢失无前缀 `backdrop-filter`。
  
  `backdrop-filter` 与 `-webkit-backdrop-filter` 相邻时，lightningcss 会把「无前缀在前、前缀在后」当成重复属性，只保留后一条 `-webkit-`，导致 Chrome / Firefox 的毛玻璃全部失效。现将所有相邻对改为前缀在前、无前缀在后，并在 `bun run style:check` 中新增同规则内前缀声明顺序校验，防止新增组件再写反。
- 929f8b1: 修复 `UCard` 嵌套时「只有透明、没有毛玻璃」的问题。
  
  此前嵌套在卡片或弹层（`u-dialog` / `u-drawer` / `u-dropdown` / `u-tip` / `u-message-confirm` / `um-sheet`）内部时，规则只把 `backdrop-filter` 置为 `none`，背景仍保留 90% 半透明的 `--u-bg-surface-top`，渲染成一块既不透亮也不磨砂的平色块，与文档「毛玻璃关闭时回落 `--u-bg-color-top`」的契约不符。现在嵌套场景整条玻璃链一起回落：背景换成不透明的 `--u-bg-color-top`，`backdrop-filter: none`。

## 1.5.4

### Patch Changes

- fc40534: 修复组件样式引用了主题未定义 token、弹出层字号失效与第三方 `color-mix` 前景色丢失的问题。
  
  - `UFormItem` / `UPaginator` 的字号改用 `--u-font-size-main-<size>`：此前引用的 `--u-form-component-font-size-*` 在主题里从未定义，且未带回退，实际取不到值。
  - `UDivider` 的垂直/带文字间距与 `UAnchor` 的字号补齐 size 参数：`fn.use-var(gap)`、`fn.use-var(font-size-main)` 会编译成 `var(--u-gap)` / `var(--u-font-size-main)`，而主题只输出带尺寸后缀的版本，这些 token 解析为空。
  - `UFormItem` 的 tips 字号改由 `UTip` 的 `size` 档承载：`UTip` 的内容 teleport 到 `#pop-container`，`__tips` 上的祖先尺寸选择器命中不到；`TipProps` 同步新增 `size`。
  - `UFormItem` 与 `UForm`（移动端）的卡片底色改用已定义的 `--u-bg-color-top`：`fn.use-var(bg-color)` 指向不存在的 `--u-bg-color`。
  - `UAiBubble` 为 markstream diff 折叠行补实色回退：库用 `color-mix(in lab, ...)` 派生文字色，Chrome 103 不支持该语法，整条声明失效导致该行文字色丢失。

## 1.5.3

### Patch Changes

- b997d7d: 修复 `setOverlayContainer` 在发布产物中被 tree-shake、深路径导入拿到 `undefined` 的问题，并补上对应 d.ts。
  
  `components/_internal/overlay-container` 此前只被包内组件间接依赖，不在 `pack.entry` 内，`unbundle` 构建只保留了被引用的 `getOverlayContainer` / `useOverlayScrollLock`，`setOverlayContainer` 与 `container` / `scrollLockEl` 两个模块状态一起被摇掉，且不产出 d.ts。宿主（手机壳 / device shell）经 `@veltra/mobile/components/_internal/overlay-container` 深路径注册承载元素时拿到 `undefined`，构建报 `IMPORT_IS_UNDEFINED`，弹层回退挂 body：
  
  ```ts
  import { setOverlayContainer } from '@veltra/mobile/components/_internal/overlay-container'
  // 1.5.2：setOverlayContainer 为 undefined
  // error: IMPORT_IS_UNDEFINED（宿主打包阶段）
  ```
  
  该文件现作为独立 entry 输出，`dist/components/_internal/overlay-container.js` 完整导出 `setOverlayContainer`、`getOverlayContainer`、`useOverlayScrollLock`，同名 `.d.ts` 一并产出；包内弹层组件仍 import 同一份产物，状态单例不变。公开根导出不变。
  
  该子路径同时改为 `exports` 中的显式条目（`types` 指向 `.d.ts` 全名、`import` 指向 `.js`），修好 `.d.ts` 类型解析与 Node ESM 解析，不再依赖打包器补扩展名。不带扩展名导入现在对 `tsc`（`bundler` / `NodeNext`）与 Node ESM 均可直接使用：
  
  ```ts
  import { setOverlayContainer } from '@veltra/mobile/components/_internal/overlay-container'
  
  setOverlayContainer(shellEl, contentScrollEl)
  ```
  
  此前该写法在 `tsc` 下报 `TS2307: Cannot find module`（`./*` 通配的 `types` 目标无扩展名，TS 不在 exports 目标里补全），Node ESM 下报 `ERR_MODULE_NOT_FOUND`，只有打包器能兜住。
- f64abb4: 修复组件声明文件此前未产出、以及子路径 `types` 无扩展名导致的宿主类型检查失败。
  
  **组件声明文件缺失**：`vp pack` 的默认 `tsc` 生成器只 emit `.ts` 的声明，`.vue` SFC 一个都不产出，`dist/index.d.ts` 里 92 条相对引用有 43 条指向不存在的 `components/<name>/<name>.d.ts`。宿主 `skipLibCheck: false` 时只要 `import { UButton } from '@veltra/mobile'` 就会喷几十条：
  
  ```text
  node_modules/@veltra/mobile/dist/index.d.ts: error TS7016:
    Could not find a declaration file for module './components/button/button.js'
  ```
  
  现在 `pack.dts` 走 vue-tsc 通道（`vue: { vueCompilerOptions: { skipTemplateCodegen: true } }`），SFC 的 `props` / `emits` / `exposed` / `slots` 声明全部产出，悬空数 43 → 0。组件类型是真实类型而非 `any`：`ButtonProps.size` 传 `'huge'` 仍报错。
  
  **子路径 `types` 无扩展名**：`"."` / `"./*"` 之外的子路径原本 `types: "./dist/*"`，TS 不在 exports 目标里补扩展名，`tsc`（`bundler` 与 `NodeNext`）报 `TS2307`，Node ESM 报 `ERR_MODULE_NOT_FOUND`，只有打包器兜得住。`import '@veltra/mobile/components/button/style'` 此前直接 `TS2882`。现在通配改为带扩展名的 `./*` + `./*.js` 两条（`types` → `./dist/*.d.ts`、`import` → `./dist/*.js`），不带扩展名与带 `.js` 两种写法都能被 `tsc`、Node ESM 与打包器解析；不存在的路径仍然解析失败。
  
  公开根导出与发布内容（`files`）不变。

## 1.5.2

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

## 1.5.1

### Patch Changes

- 66d9366: `UBadge` 新增角标定位：`position` 选择四角（默认 `top-right`），`offset` 以 `[x, y]` 微调位移，`inset` 将角标收进宿主边界内，避免被 `overflow: hidden` 裁剪，`overlap="circular"` 使角标贴合圆形头像或按钮。省略默认插槽时改为行内独立展示。

## 1.5.0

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

### Patch Changes

- b16f066: 修复 `UCheckbox` 与 `USwitch` 在只读态被点击后未回拨原生输入框状态，导致解除只读后首次点击无响应的问题。
  
  修复 `vLoading` 宿主容器内部 DOM 被外部清空后遮罩无法重新挂载的问题。
  
  修复 `UDialog` 与 `UDrawer` 在关闭退场动画未完成时重新打开导致状态卡死或重复触发 `closed` 的问题。
  
  修复 `UFloatButton` 指针快速划过时延迟展开悬停菜单的问题，以及移动端 `UFormItem` 在不支持 `:has()` 的浏览器（Chrome 102+）下文本域对齐与禁用态样式失效的问题。

## 1.4.0

### Minor Changes

- 5d195a4: 补充 Alert 主题变量，`UPalette` 新增 `change` 事件，并优化 `UTimeline`、`USegmented`（移除分段滑块 DOM）、`USteps`（已完成圆点按主题系列区分填充）、`UDescriptions`、`UFormItem` 与 `UMessageConfirm` 的样式与布局。
- 5d195a4: 新增毛玻璃表面样式与主题切换过渡支持：配置 `bg.filter.blur` 时面板与浮层组件自动应用毛玻璃效果，`loadTheme` 等主题切换支持过渡动画。

### Patch Changes

- 361945d: 移除列表组件 `UList`、`UListItem`（`<u-list>` / `<u-list-item>`）。`@veltra/desktop` 与 `@veltra/mobile` 不再导出这两个组件，以及 `ListProps`、`ListEmits`、`ListExposed`。样式入口 `@veltra/desktop/components/list/style`、`@veltra/mobile/components/list/style` 一并删除。条目行用原生 `ul` / `li`；桌面端需要细滚动条时用 `UScroll`，并设置 `tag="ul"`。

## 1.3.1

### Patch Changes

- 4c61969: 修复表单禁用字段无视觉差异：行式表单以整行降透明度呈现禁用态，input 禁用文字补标准 `color` 并灰化 placeholder 与前后缀。

## 1.3.0

### Minor Changes

- 727bcd1: 新增树形选择器组件 `UTreeSelect`：底部弹层树形选择，`data` 支持静态数组或返回 `Promise` 的函数（远程搜索），`disabled-node` 支持字段名或 `(node) => boolean` 自定义节点禁用判定，`filterable` 支持本地过滤与远程搜索。

## 1.2.0

### Minor Changes

- 2fc5869: 组件样式改为随组件模块自身按需加载：组件 SFC 的 script 首部 `import './style'`，宿主显式 `import { UButton } from '@veltra/desktop'` 即可获得对应样式（依赖组件样式一并带出），不再需要 `@veltra/vite` resolver 或手动 `import '@veltra/desktop/components/<name>/style'`。未用到的组件与样式保持同粒度 tree-shake。`@veltra/vite` 已废弃并在 npm 标记 deprecate；全量样式入口 `@veltra/<pkg>/style` 与 `install` 全局注册不受影响。

## 1.1.7

### Patch Changes

- d6ba097: 修复 `UForm` 行式表单（label 左置）中文本域行的对齐：label 改为与文本域首行文本（含 placeholder）顶对齐，占位符不再相对 label 视觉上浮；`label-position="top"` 形态不受影响。
- Updated dependencies [bf4bcdd]
  - @veltra/styles@2.0.0
  - @veltra/compositions@2.0.0
  - @veltra/utils@2.0.0

## 1.1.6

### Patch Changes

- 78b3ea6: 修复各组件尺寸档视觉尺寸被触控热区或下限抹平的问题。此前 15 个组件用 `min-height: max(高度档, 44px)` 兜底热区，small / default 两档高度都被抬到 44px；现改为视觉尺寸按档生效，不足 44px 的点击命中区域由伪元素上下外扩补足（触发器类用 `::before`，不拦截清除 / 箭头等内部按钮）。受影响组件：select、multi-select、cascade、date-picker、time-picker、input、textarea、checkbox、checkbox-group、radio、switch、tabs、segment、list。连带修正：input / textarea 移除根元素 `overflow: hidden` 并补根元素点击聚焦；行内清除与前后缀按钮改用垂直居中的 44px 命中层；radio / checkbox 指示器与 steps 圆圈去掉 20px / 40px 下限，small 与 default 不再等大。
- 78b3ea6: `UProgress` 的 `type` 改为可选并默认 `primary`。此前为必填，且组件颜色完全依赖 type 修饰类，不传时条形与圆环没有颜色；现与 badge / button / message / tag 的可选惯例一致，无 type 用法直接可用。

## 1.1.5

### Patch Changes

- 16bbe77: 修复 `UButton` 小 / 中按钮渲染高度相同：此前触控热区兜底把两档高度都抬到 44px，三档尺寸只剩 large 有区分。现在小 / 中 / 大按钮分别按 32 / 40 / 48px 生效，点击命中区域仍不小于 44×44。

## 1.1.4

### Patch Changes

- d641043: 放缓入场缓动曲线，恢复 150ms 级微交互的可感知过程。
  
  - 主题 `transition.easeOut` 由 `cubic-bezier(0.23, 1, 0.32, 1)` 改为 `cubic-bezier(0.33, 1, 0.68, 1)`。原曲线在 15ms 就走完 40%、75ms 走完 97%，150ms 级的过渡几乎是一帧闪出；新曲线前段仍快，但整个过程可见。
  - `fade-scale`、`slide-down` / `slide-up`、`zoom-in` 系列、`UTag`、`UMTag`、`UTip`、AI 对话面板与 `UDialog` 最大化翻转里写死的同一条曲线同步替换，避免主题 token 与局部硬编码分叉。
  - `UScroll` 滚动条出现/隐藏时长由 `fast`（0.15s）改为 `normal`（0.25s）；悬停变宽保持 `fast`，但曲线随主题更新，不再瞬移。

## 1.1.3

### Patch Changes

- 修复 `UButton` 加载状态图标旋转动画不生效：模板上的 `is-loading` 修饰类与样式选择器不匹配，改为 `m.bem($root-name, icon)` 生成 `.um-button__icon` 后动画与尺寸规则恢复；同时将日期选择器翻页箭头调整为主题主色加粗。

## 1.1.2

### Patch Changes

- 690cce4: 修复 `UDescriptions` 用 `v-for` 渲染 `UDescriptionsItem` 时子项全部丢失的问题，`<template>` 包裹与成组条件渲染同样恢复可用。

## 1.1.1

### Patch Changes

- 251c518: 重发 1.1.0 的修复版：此前发布流程跳过了 mobile 构建，发布产物缺少 `dist` 导致宿主 import 无法解析；本版本起 tarball 恢复携带 `dist`。

## 1.1.0

### Minor Changes

- c4f39bb: 新增 `UUploader` 上传组件，支持 `v-model` 文件列表、`accept` 类型过滤、`maxCount` / `maxSize` 数量与大小限制、自定义 `upload` 上传函数及内置图片预览。
- 4b2cc00: 新增级联选择器 `UCascade`，多选时已选标签按宽度折叠为 +N。
- 1e13ae3: 变更进出场动效，高频控件不再从零放大，共享过渡去掉过冲。
  - 复选框、单选框、输入框与多行文本的勾选不再使用 `zoom-in`。
  - `UTag` 出现时从 `scale(0.96)` 淡入，不再从 0 放大。
  - 共享过渡 `fade-scale` 进入从 `scale 0.96`、离开到 `scale 0.98`，时长 200ms / 160ms，曲线改为 `cubic-bezier(0.23, 1, 0.32, 1)`；`slide` 与 `zoom-in` 系列使用同一条曲线，主题 `easeOut` 同步为这条曲线。
  - `UDrawer` 离开使用同一条 ease-out。
  - `USegment` 选中滑块跟随选项滑动；`UTabs` 指示条跟随当前标签，内容不再交叉淡入淡出。
  - `prefers-reduced-motion: reduce` 时，`fade-scale`、`slide`、`zoom-in` 与消息、确认弹窗只保留透明度过渡。

### Patch Changes

- f3b6037: 修复 `USegment` 滑块在 transform 缩放的祖先元素内定位偏移。
- ce71084: 修复 `UMultiSelect` 已选标签在表单内被挤压换行，现按宽度折叠。
- 816d4dd: 修复 `UBadge` 显隐切换后角标偏离宿主右上角。
- b9558f6: 修复 `UTimeline` 自定义节点与竖线未同心对齐。
- 01a1ec7: 修复 `UTimePicker` 滚轮数字被高亮带遮挡。
- af06422: 修复 `UDialog` / `UDrawer` 遮罩透明不可见，改用 rgba 背景。
- 40ef1d5: 修复 `UMessageConfirm` 遮罩透明不可见，操作按钮区改为贴底。
- 4132931: 变更 `UCollapse` 为填充式灰卡层次，按压反馈对齐移动端惯例。
- f1732fc: 修复 `UDescriptions` 边框模式单元格留白丢失与 `vertical` 布局灰底不生效。
- a5480e2: 修复底部弹层标题未水平居中。
- 91cb560: 收紧 `UCheckboxGroup` 行距，按尺寸收敛。
- 7d188cc: 裸表单控件支持将 `label-position` / `label-width` 透传给 `UFormItem`。
- 24c2c95: 修复表单内嵌 `UTextarea` 带边框顶贴分割线，现去边框。
- 974c555: 修复 `UBadge` 个位数角标呈竖椭圆，现呈正圆。
- 88078a8: 修复 `UDialog` 全屏模式未铺满屏幕边缘。
