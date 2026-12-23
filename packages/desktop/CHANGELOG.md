# @veltra/desktop

## 2.9.0

### Patch Changes

- 70f26e3: 升级 `@cat-kit/core` 与 `@cat-kit/fe` peer 依赖范围至 `^1.3.0`。

## 2.8.6

### Patch Changes

- f037203: 修复 `UBatchEdit` 列表模式操作列在部分主题下宽度不足导致操作按钮换行的问题。
- f037203: 修复开启毛玻璃主题后 `UDrawer`、`UDialog`、`UMessage`、`UMessageConfirm` 及移动端底部弹层在进出过渡或拖拽瞬间出现背景模糊突兀跳变的问题。
- f037203: 修复 `usePop` 浮层箭头首次定位失真、翻转方向后残留旧偏移及贴近圆角溢出的问题；修复 `UTip` 复用或翻转时方向状态未同步的问题，优化浅色与暗色模式气泡阴影并避免箭头拦截指针事件。
- f037203: 修复 `UScroll` 内容区内部层级元素（如表格表头与表脚）覆盖滚动条的问题。
- f037203: 新增 `UTable` 列配置 `TableColumn.textEllipsis` 支持按列独立开启或关闭单行省略与溢出提示，并将溢出提示收敛为仅对纯文本且实际截断的单元格弹出（多选、单选、序号列默认关闭）；修复 `UTable` 固定列横向滚动阴影刷新延迟、状态不同步、被单元格裁剪及修改原始列配置的问题，并增强暗色模式下的固定列阴影表现。
- f037203: 变更桌面端、移动端、AI 与 Sheet 组件字号统一使用主题 `font-size-*` token，调整默认主题辅助字号 `font-size-assist` 档位为 `11px` / `12px` / `13px`，并使表单错误提示与 `UText` 预设随主题字号联动。

## 2.8.5

### Patch Changes

- faf9c26: 修复 `UKanban` 看板列卡片在毛玻璃主题下半透明背景缺少模糊的问题：卡片改用毛玻璃表面，开启毛玻璃时呈现半透明模糊、关闭或降级时回落不透明实底；列容器固定使用不透明实底，避免半透明主题下透出页面内容。

## 2.8.4

### Patch Changes

- 052df9a: 变更 `@veltra/desktop` 的 `@codemirror/*` 依赖为外置运行时依赖，移除内联打包与路径重定向。
- 052df9a: 修复 `UFileViewer` 在过冲动画主题下列表项与操作按钮的背景色过渡闪烁，并补充列表项垂直间距。

## 2.8.3

### Patch Changes

- c70f820: 修复 `UCodeEditor` 内联的 CodeMirror 依赖在 `unbundle` 构建下输出到 `dist/node_modules/` 被打包忽略导致下游构建 `UNRESOLVED_IMPORT` 的问题。

## 2.8.2

### Patch Changes

- f8077db: 实心按钮（`UButton`）按底色自动推导 `--u-color-on-primary`、各状态前景与悬停叠层对比度，避免浅色底色下文字辨识度不足；主题字体改为按字族与包路径按需加载。
- f8077db: 升级 `UFileViewer` 与 `UImagePreviewer` 预览交互体验：
  
  - `UImagePreviewer` 新增 `rotatable` 属性、`rotate-change` 事件与 `rotateLeft` / `rotateRight` 方法，支持 90° 旋转与 `R` / `Shift+R` 快捷键。
  - `UFileViewer` 重构为单行顶栏、悬浮控制台与点阵画布布局，新增内嵌全屏扩展与图片旋转能力，内置按需加载 PDF JBIG2 / JPEG2000 解码器；移除 `sidebarWidth` 与 `downloadable` 属性。
- f8077db: 修复 `UKanban` 跨列拖拽时卡片重复与视图冻结异常。

## 2.8.1

### Patch Changes

- 5436368: 表格与组件状态底色改用主题派生值：
  
  - `UTable` 数据区固定使用不透明实底，斑马纹 / 悬停行改用 `--u-bg-color-row-stripe` / `--u-bg-color-row-hover`，固定列与表脚滚动不再透字；斑马纹并入 4-bit 行修饰查找表，树形模式按展平可见行序取奇偶。
  - `UCard` 的玻璃嵌套回落交由 `glass-surface` mixin 下发的继承变量处理，`UDialog` / `UDrawer` / `UDropdown` / `UTip` 内的卡片与移动端各层级表现一致。
  - `UButton` / `USwitch` 的悬停覆盖层、`USteps` 完成态图标底色改为基于主题色的半透明派生，深色主题不再写死白色叠层。
  - 修复 `UContextMenu` 展开项悬停背景回退到未定义变量的情况，改用 `--u-bg-color-option-hover`。
  - 内部状态变量统一为 `--<component>-*` 命名，去掉下划线前缀。

## 2.8.0

### Minor Changes

- 48ea403: 主题系统重构：保留 `lightTheme` / `darkTheme` 默认基座，新增 11 套带本地字体的主题，移除旧的非默认预设。
  
  - 新增浅色主题：`warmPaperTheme`、`milkySoftTheme`、`dopaminePopTheme`、`inkWashTheme`、`frostedAcrylicTheme`、`editorialBroadsheetTheme`。
  - 新增深色主题：`cinemaScopeTheme`、`techToyTheme`、`futureSciFiTheme`、`midnightVinylTheme`、`noirAtelierTheme`。
  - 移除 `irisTheme`、`celadonTheme`、`guochaoTheme`、`wildTheme`、`newspaperTheme`、`auroraTheme`、`midnightTheme`、`neonTheme`、`gildedTheme`、`metalTheme`；迁移时改用上面对应的新主题，或继续使用 `lightTheme` / `darkTheme` 派生。
  - `Theme` 新增 `font-family-display`、`font-family-label`、`font-weight-title`、`font-weight-body` 可选 token；`UIThemeOptions` 新增 `loadFonts`，`loadTheme` 应用主题时按需动态加载该主题字体，字体文件随 `@veltra/styles` 本地分发，不请求 CDN。
  - `UButton` 语义色按钮默认文字色改用 `--u-color-on-primary`，深色主题下的亮色 success / warning / danger / info 按钮自动使用深色前景；`UButton` / `UTag` / `USegment` 支持 `button.radius`、`tag.radius`、`segment.radius` 组件级覆盖。
  - `UCard`、`UDialog`、`UDrawer`、`UMessageConfirm` 标题与 `UText` 标题角色使用 `--u-font-family-display` / `--u-font-weight-title`，未声明时回落到原字体与 600 字重。

### Patch Changes

- 42c08ca: `UPasswordInput` 改为原生密码框，Bitwarden 等密码管理器与浏览器自动填充可以识别并填充。
  
  此前内部 `<input>` 固定为 `type="text"` + `autocomplete="off"`，靠往输入框里写入 `●` 字符再反推真实密码来遮蔽：密码管理器认不出密码框，即使被整值写入，反推出的值也是错的。现在内部 `<input>` 是原生 `type="password"`，遮蔽由浏览器完成，明文切换只改 `type`，`modelValue` 始终是真实密码。
  
  - 新增 `autocomplete` 属性，默认 `'current-password'`（登录场景）；注册 / 改密页传 `'new-password'`，API 密钥等非登录凭据传 `'off'`。
  - `UInput` 新增 `type`（`'text' | 'password'`，默认 `'text'`）与 `autocomplete`（默认 `'off'`，与此前写死的行为一致）两个属性。登录页的账号框传 `autocomplete="username"`，并与密码框放进同一个 `UForm`，密码管理器才会成对填充。
  - 只读态（含 `UForm` 整表只读）下密码仍按 `●` 掩码输出；`UInput` 传 `type="password"` 时只读态同样掩码，不输出明文。
  - 浏览器自动填充后，输入框的底色与文字色与未填充时保持一致。此前 `UInput` 在 `:-webkit-autofill` 上写的 `color: … !important` 被浏览器 UA 样式的 `!important` 压过，并不生效。
  
  迁移：此前依赖「密码框不会被浏览器自动填充」的用法——例如用 `UPasswordInput` 承载 API 密钥——改传 `autocomplete="off"`。`PasswordInputProps` 不再包含 `type`（此前传入也不生效）。

## 2.7.2

### Patch Changes

- 47d10a4: 修复 `UForm` 只读时，组合控件显式传 `readonly=false` 无法解锁内部子控件。
  
  此前组合控件（`USelect` / `UTreeSelect` / `UDatePicker` / `UTimePicker` / `UCascade` / `UAutoComplete` / `UPalette` / `UCheckboxGroup` / `UMultiSelect` / `UMultiTreeSelect` / `UConditionEditor` / `UCodeEditor`）内部的 `UInput` / `UCheckbox` / `USelect` 拿不到外层解析后的 `readonly`，而是越级继承 `UForm` 的 `readonly`：下拉触发器退化成纯文本点不开，面板内的复选框点不动。现在内部控件一律以组合控件自身的只读状态为准。
  
  两处随之统一的表现：
  
  - `UTree` 没有只读态，节点复选框不再被表单只读拦截，与行点击勾选的行为一致。
  - `UConditionEditor` 只读时内部下拉统一保持禁用的控件形态，`UCodeEditor` 只读时语言下拉仍可切换；此前是否退化成纯文本取决于只读来自自身还是表单。
- 12f8e82: `UFormItem` 根节点新增 `is-readonly` 状态类，表单项级的只读视觉（label 次级色、值的浅色圆角条）从 `.u-form.is-readonly` 下沉到 `.u-form-item.is-readonly`，只在表单项自身只读时生效。
  
  由此支持「整表只读、局部字段可编辑」：`UForm` 保持 `readonly`，只给可编辑的字段传 `:readonly="false"`，该字段不再被套上只读灰条与次级 label。表单级的 `.u-form.is-readonly` 只保留只读行距。
  
  迁移：若曾用 `.u-form.is-readonly .u-form-item__content` 一类选择器定制只读表单项，请改为 `.u-form-item.is-readonly` 下的选择器。

## 2.7.1

### Patch Changes

- 531377f: `UCard` 内边距统一挂在根节点并暴露 `--u-card-padding` / `--u-card-gap`：标题区 / 正文区 / 操作区不再带独立内边距、不画分隔线、不分底色，区块之间只留间距，`UCardCover` 靠负 margin 通栏。移除 `--u-card-header-bg` / `--u-card-action-bg` 与 `UCardContent` 的 `cover` 属性；需要分隔线或浅色标题底时在区块内自行加 `UDivider` / 背景。
- 508de0c: 新增 `border-beam` 边框流光 mixin 与全局 `border-beam.css`，`UCard` 支持 `hoverBeam` 悬停流光。
- 5e14403: `UProgress` 条形进度文本改为固定居中于轨道：填充段内为白色、轨道段为正文色，进度很小时文本不再被填充条裁掉。

## 2.7.0

### Minor Changes

- d2247a9: 重做 `URichTextEditor` 的链接与图片能力，修复占位文本与列表重叠。
  
  - **修复插入链接不生效**：Lexical 0.53 的 `registerRichText` 不再内置 `TOGGLE_LINK_COMMAND` 监听，此前只注册 `LinkNode` 导致 `dispatchCommand` 无人响应、点击链接按钮静默失败。现由组件自行注册该命令并处理链接插入。
  - **链接改用内置弹层**：替换浏览器原生 `prompt`。弹层含链接地址、新窗口开关、取消 / 确定；选区在链接内时进入编辑态，回显原地址并提供「移除链接」；选区折叠时额外提供「显示文字」输入，地址自动补协议（`example.com` → `https://example.com`）。点击链接统一在新窗口打开（编辑态与只读态一致，不再整页跳走），拖选链接文字不触发打开。
  - **修复插入列表后占位文本不消失**：判空从 `getTextContent().trim()` 改为按块级结构判断（仅「唯一一个空段落」算空），空列表 / 空引用的文本内容是换行符，此前被误判为空文档导致占位文本与列表项重叠。
  - **图片改为配置式上传（破坏性变更）**：`image` 类型由 `boolean` 改为 `false | RichTextImageConfig`，默认 `false`。配置 `upload` 由宿主上传返回地址，或配置 `base64: true` 直接内联 data URL；两者都未配置时不渲染图片按钮、粘贴与拖拽图片文件不生效。新增 `maxSize`（默认 10MB）与 `onError` 回调。
  - **移除 `uploadImages` 延迟上传**：图片插入时即以本地预览占位（带 loading 遮罩），上传完成后自动换成正式地址；上传期间不写 `v-model`，因此 `v-model` 中不再出现 `blob:` 待上传地址。`RichTextEditorExposed` 随 `uploadImages` 一并移除，组件不再暴露 ref 方法。
  
  迁移：原先用 `:image="true"` 的页面改为 `:image="{ upload: uploadImageApi }"` 或 `:image="{ base64: true }"`；原先调用 `ref.uploadImages(upload)` 的提交链路直接改用 `image.upload`，提交前无需再额外处理。

### Patch Changes

- 2128e01: 修复毛玻璃在 lightningcss 1.33 压缩后丢失无前缀 `backdrop-filter`。
  
  `backdrop-filter` 与 `-webkit-backdrop-filter` 相邻时，lightningcss 会把「无前缀在前、前缀在后」当成重复属性，只保留后一条 `-webkit-`，导致 Chrome / Firefox 的毛玻璃全部失效。现将所有相邻对改为前缀在前、无前缀在后，并在 `bun run style:check` 中新增同规则内前缀声明顺序校验，防止新增组件再写反。
- 929f8b1: 修复 `UCard` 嵌套时「只有透明、没有毛玻璃」的问题。
  
  此前嵌套在卡片或弹层（`u-dialog` / `u-drawer` / `u-dropdown` / `u-tip` / `u-message-confirm` / `um-sheet`）内部时，规则只把 `backdrop-filter` 置为 `none`，背景仍保留 90% 半透明的 `--u-bg-surface-top`，渲染成一块既不透亮也不磨砂的平色块，与文档「毛玻璃关闭时回落 `--u-bg-color-top`」的契约不符。现在嵌套场景整条玻璃链一起回落：背景换成不透明的 `--u-bg-color-top`，`backdrop-filter: none`。

## 2.6.6

### Patch Changes

- 33ab23b: 修复 UKanban 的两个拖拽缺陷：
  
  - `change` 改为在一次拖拽真正结束后才触发，只触发一次。此前 `onSort` / `onTransfer` 在 dragover 阶段就会通知，消费者照文档「拖完落库」接入时会在拖拽中途回填 `columns`，松手后拖拽库仍写入旧对象，同一张卡片按 `cardKey` 渲染两份。**行为变更**：依赖「指针进入目标列即触发」的下游需改用 `update:columns`，或将落库逻辑放到拖拽结束后。
  - 虚拟滚动下列在拖拽期间被外部整体替换（WS 推送 / 轮询刷新）不再整列消失：冻结窗口改为按 `cardKey` 重新绑定到新列表的等价卡片，此前按对象引用过滤会让源列渲染成空且松手后也无法恢复。
  
  `@veltra/compositions` 补充重导出 `@formkit/drag-and-drop` 的 `state` 与 `isDragState`，供需要监听全局拖拽生命周期的组件使用。

## 2.6.5

### Patch Changes

- fc40534: 修复组件样式引用了主题未定义 token、弹出层字号失效与第三方 `color-mix` 前景色丢失的问题。
  
  - `UFormItem` / `UPaginator` 的字号改用 `--u-font-size-main-<size>`：此前引用的 `--u-form-component-font-size-*` 在主题里从未定义，且未带回退，实际取不到值。
  - `UDivider` 的垂直/带文字间距与 `UAnchor` 的字号补齐 size 参数：`fn.use-var(gap)`、`fn.use-var(font-size-main)` 会编译成 `var(--u-gap)` / `var(--u-font-size-main)`，而主题只输出带尺寸后缀的版本，这些 token 解析为空。
  - `UFormItem` 的 tips 字号改由 `UTip` 的 `size` 档承载：`UTip` 的内容 teleport 到 `#pop-container`，`__tips` 上的祖先尺寸选择器命中不到；`TipProps` 同步新增 `size`。
  - `UFormItem` 与 `UForm`（移动端）的卡片底色改用已定义的 `--u-bg-color-top`：`fn.use-var(bg-color)` 指向不存在的 `--u-bg-color`。
  - `UAiBubble` 为 markstream diff 折叠行补实色回退：库用 `color-mix(in lab, ...)` 派生文字色，Chrome 103 不支持该语法，整条声明失效导致该行文字色丢失。

## 2.6.4

### Patch Changes

- 25c73d9: 修复 `UGroupInput` 的默认插槽在类型层面推导为空对象、宿主模板写 `#default="{ item }"` 取不到 `item` / `index` 的问题。组件补充 `defineSlots` 声明，作用域类型为 `{ item: GroupItem; index: number }`；运行时行为不变。
- 25c73d9: 放宽导航图标类型并补充说明：`NavItem.icon` 的组件分支由 `DefineComponent` 改为 `Component`，与 `UButton` / `UToolbar` / `UContextmenu` 等组件 `icon` 字段一致，宿主传 `@veltra/icons` 图标不再需要 `as DefineComponent` 强转。运行时行为不变，字符串仍按图片 URL 渲染为 `<img>`。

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

### Patch Changes

- 66d9366: `UBadge` 新增角标定位：`position` 选择四角（默认 `top-right`），`offset` 以 `[x, y]` 微调位移，`inset` 将角标收进宿主边界内，避免被 `overflow: hidden` 裁剪，`overlap="circular"` 使角标贴合圆形头像或按钮。省略默认插槽时改为行内独立展示。
- 66d9366: `ULayout` 拖拽手柄不再整条铺底色：常态、hover、拖拽中均保持透明，只靠居中图标变色（弱化 → 主色）做指示，避免 10px 宽的整条矩形色块填满相邻列圆角之间的缺口。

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

### Patch Changes

- b16f066: 修复 `UCheckbox` 与 `USwitch` 在只读态被点击后未回拨原生输入框状态，导致解除只读后首次点击无响应的问题。
  
  修复 `vLoading` 宿主容器内部 DOM 被外部清空后遮罩无法重新挂载的问题。
  
  修复 `UDialog` 与 `UDrawer` 在关闭退场动画未完成时重新打开导致状态卡死或重复触发 `closed` 的问题。
  
  修复 `UFloatButton` 指针快速划过时延迟展开悬停菜单的问题，以及移动端 `UFormItem` 在不支持 `:has()` 的浏览器（Chrome 102+）下文本域对齐与禁用态样式失效的问题。

## 2.5.0

### Minor Changes

- 5d195a4: 补充 Alert 主题变量，`UPalette` 新增 `change` 事件，并优化 `UTimeline`、`USegmented`（移除分段滑块 DOM）、`USteps`（已完成圆点按主题系列区分填充）、`UDescriptions`、`UFormItem` 与 `UMessageConfirm` 的样式与布局。
- 5d195a4: 新增毛玻璃表面样式与主题切换过渡支持：配置 `bg.filter.blur` 时面板与浮层组件自动应用毛玻璃效果，`loadTheme` 等主题切换支持过渡动画。
- 5d195a4: `UKanban` 新增列内虚拟滚动支持：列有确定高度时卡片在列内滚动容器虚拟挂载，拖拽过程中冻结窗口避免数据错位。
- 5d195a4: 移除 `UProgressNodes` 进度节点组件及其类型与样式导出，横向步骤进度场景改用 `USteps`。
  
  ```vue
  <!-- 旧 -->
  <u-progress-nodes :nodes="nodes" />
  
  <!-- 新 -->
  <u-steps :steps="steps" />
  ```

### Patch Changes

- 661d418: `useDnD` 默认隐藏拖拽占位元素（无需额外配置），并同步清理 `UKanban` 中冗余的占位样式配置。
- 361945d: 移除列表组件 `UList`、`UListItem`（`<u-list>` / `<u-list-item>`）。`@veltra/desktop` 与 `@veltra/mobile` 不再导出这两个组件，以及 `ListProps`、`ListEmits`、`ListExposed`。样式入口 `@veltra/desktop/components/list/style`、`@veltra/mobile/components/list/style` 一并删除。条目行用原生 `ul` / `li`；桌面端需要细滚动条时用 `UScroll`，并设置 `tag="ul"`。
- 8f47aec: 移除穿梭框组件 `UTransfer`（`<u-transfer>`）、其样式入口 `@veltra/desktop/components/transfer/style` 及类型导出 `TransferOption`、`TransferDirection`、`TransferProps`、`TransferEmits`、`TransferExposed`。平铺数据多选改用 `UMultiSelect`：`dataSource` 作为 `options` 传入，选项字段 `key` 通过 `value-key="key"` 映射，`v-model` 仍为已选项集合；树形数据改用 `UTreeSelect`。
  
  ```vue
  <!-- 旧 -->
  <u-transfer v-model="targetKeys" :data-source="options" />
  
  <!-- 新 -->
  <u-multi-select v-model="targetKeys" value-key="key" :options="options" />
  ```
- 4f95c49: `UTextarea` 视觉优化：内边距与行高随尺寸调整；清空按钮移到右上角且仅在有值并悬停或聚焦时显现与预留右侧内边距，平常不浪费横向空间；字数统计移至输入框外右下方（不遮挡滚动文字、不与拖拽手柄冲突），格式由「剩余字数/上限」改为「已输入字数/上限」并在达到上限时变为警告色。修复 `:resize="false"` 不生效；开启 `autosize` 时自动禁止拖拽拉伸。

## 2.4.0

### Minor Changes

- 2fc5869: 组件样式改为随组件模块自身按需加载：组件 SFC 的 script 首部 `import './style'`，宿主显式 `import { UButton } from '@veltra/desktop'` 即可获得对应样式（依赖组件样式一并带出），不再需要 `@veltra/vite` resolver 或手动 `import '@veltra/desktop/components/<name>/style'`。未用到的组件与样式保持同粒度 tree-shake。`@veltra/vite` 已废弃并在 npm 标记 deprecate；全量样式入口 `@veltra/<pkg>/style` 与 `install` 全局注册不受影响。

## 2.3.0

No changes in this release.

## 2.2.0

No changes in this release.

## 2.1.0

No changes in this release.

## 2.0.1

### Patch Changes

- 068285d: 表格末行分隔线对齐 Element Plus 取舍：末行恒有下边框，不再按贴底状态去线；仅有表脚时由表脚顶线代言、末行去线。内容贴底时末行线与容器底边框相邻呈 2px，与 Element Plus 表现一致。

## 2.0.0

2026-05-08 的历史发布，版本号已被该次发布占用；该版本内容对应仓库早期状态，与 2.0.x 当前内容不一致，请使用 2.0.1 及以上版本。

## 1.16.1

### Patch Changes

- d641043: 放缓入场缓动曲线，恢复 150ms 级微交互的可感知过程。
  
  - 主题 `transition.easeOut` 由 `cubic-bezier(0.23, 1, 0.32, 1)` 改为 `cubic-bezier(0.33, 1, 0.68, 1)`。原曲线在 15ms 就走完 40%、75ms 走完 97%，150ms 级的过渡几乎是一帧闪出；新曲线前段仍快，但整个过程可见。
  - `fade-scale`、`slide-down` / `slide-up`、`zoom-in` 系列、`UTag`、`UMTag`、`UTip`、AI 对话面板与 `UDialog` 最大化翻转里写死的同一条曲线同步替换，避免主题 token 与局部硬编码分叉。
  - `UScroll` 滚动条出现/隐藏时长由 `fast`（0.15s）改为 `normal`（0.25s）；悬停变宽保持 `fast`，但曲线随主题更新，不再瞬移。

## 1.16.0

### Minor Changes

- 130e3da: 新增 `UTree` / `UMultiTreeSelect` 的可选函数属性 `showCheckbox(item, node): boolean`，用于决定某个节点是否渲染复选框。签名与 `disabledNode` 一致，整棵树构建完成后调用，默认不传时每个节点都显示复选框。
  
  - 返回 `false` 的节点不渲染 checkbox；展开图标、节点文本与点击展开保持原样，`checkOnClickNode` 对它不触发勾选。
  - 该节点不作为勾选值：`checkNode`、向上冒泡、`checkAll` 与 `update:checked` 都跳过它，子节点全选时也不会把它写进 `checkedData`；后代各自判定，不受影响，仍可单独勾选并进入 `modelValue`。
  - `UMultiTreeSelect` 头部「全选」的总数改为只统计复选框可见的节点（原用 `forest.size`，隐藏部分复选框后全选态会失真）；传入 `modelValue` 中隐藏复选框的节点不再回显为标签。
  - 删除标签时按节点 value 而非列表下标移除，避免可见标签被 `visibilityLimit` 折叠后误删。

## 1.15.8

### Patch Changes

- c728c1f: 修复 `UTable` 在 `textEllipsis` 模式下被截断的单元格无法看到完整文本的问题：现在悬浮单元格会弹出完整内容。
  
  - 整表只挂一个 `UTip` 实例，事件委托到表格根节点，不为每个单元格创建提示组件；单元格被省略号截断与否不做测量，开启省略号即按需展示。
  - 停留 200ms 才弹出，鼠标快速掠过不闪；提示横向对齐跟随列的对齐方式（左/中/右）。
  - 滚动表格或移出表格立即收起，避免提示跟随虚拟滚动已回收的行；跨列的展开行单元格不弹提示。
  - 提示内容限宽 360px 并自动换行，长文本不再被撑成单行。

## 1.15.7

### Patch Changes

- fa28574: fix(desktop): nav 展开图标深侧栏下变黑失去对比度
  
  展开态图标颜色由全局 token `text-color/title` 改为导航作用域变量 `--u-nav-strong-color`。浅色主题默认深侧栏底色为 `text-color/title`（近黑），原写法使展开后的箭头图标与底色同色不可见；改后四个 nav 变体（深/浅侧栏 × 浅/深主题）下均与展开行强调色一致。

## 1.15.6

### Patch Changes

- ce988e8: perf(desktop): tabs 水平指示器移入 tab-item 内部，宽度随布局逐帧跟随
  
  - 指示器不再作为独立元素由 JS 测量（offsetLeft/offsetWidth + transform）摆放，改为内嵌在每个 tab-item 中的绝对定位填充层，宽度与 item 布局天然同步
  - hover 关闭图标展开/收起（width/margin 过渡）期间，指示器不再滞后或跳变，全程零 JS 测量、零 style 写入，消除逐帧 ResizeObserver 重测带来的丢帧风险
  - 激活切换改为 opacity 交叉淡入淡出，节奏与 item 色彩过渡一致；useTabsBar 移除全部指示器测量链路

## 1.15.5

### Patch Changes

- bfab394: 修复 `UExpressionEditor` 手动按 Enter 换行丢失的问题。
  
  - 浏览器对 contenteditable 的 Enter 默认行为是插入 `<br>`，而组件从 DOM 反推模型时只读取 `textContent`，`<br>` 无文本内容导致换行被静默丢弃（粘贴多行文本走 `onPaste` 保留 `\n`，故不受影响）。
  - 现拦截 Enter（含 Shift+Enter）改为在光标处插入 `\n` 文本节点，与粘贴路径行为一致；IME 合成中用于确认候选词的 Enter 不拦截，mention / 重选面板打开时 Enter 仍优先由面板处理。
- e620bce: 修复 `URate` 彩色层图标错位与半星裁剪变形。
  
  - `.u-rate__overlay` 改为 flex 定位并与灰色底层同样居中：原来绝对定位容器里的图标按行内基线对齐，被 `line-height` 下移约 6px 后又被 `overflow: hidden` 裁掉，彩色星只剩上方针尖碎片。
  - 半星裁剪时彩色层子元素 `flex: none`，避免 50% 宽度把图标压扁。
  - `character` 字符包一层 `.u-rate__symbol`，与图标层盒模型一致，半星裁剪和字符基线与图标对齐。
  - 根节点补 `vertical-align: middle`，与并排文本基线居中对齐。

## 1.15.4

### Patch Changes

- c91530c: `UTabs` 水平标签栏滑动指示器改为点击后直接就位，不再播放滑动过渡。
  
  - 指示器原有的固定时长滑动过渡会与 hover 时关闭按钮的展开（width/margin 布局动画）互相打断，观感生硬、跳帧，直接就位后不再有冲突。
  - 指示器测量改用 `offsetLeft` / `offsetWidth` 布局几何：`:active` 按压缩放（scale 0.97）不再混进测量值，落位尺寸与激活项精确一致。

## 1.15.3

### Patch Changes

- bbe7500: 更新 `infinitable` 依赖至 `^0.3.4`。

## 1.15.2

### Patch Changes

- b61e6f0: - 修复 `UFileViewer` OFD 预览在 Chrome 102 内核上整份文件解析失败、误显示「该文件没有可预览的页面」：deflate 条目此前依赖 Chrome 103 才支持的 `DecompressionStream('deflate-raw')`，102 上构造即抛错；现按 fflate 方式内置 raw deflate 解码兜底，103+ 仍走原生解压。
  - OFD 解析或单页渲染失败时在控制台输出错误原因，不再完全静默（`error` 事件行为不变）。
- 486be85: 修复 `UFileViewer` PDF 预览在目标内核 Chrome 102 上整页渲染失败：pdfjs 依赖的 `Math.sumPrecise`、`ArrayBuffer.prototype.transferToFixedLength` 与 `Map` / `WeakMap` 的 `getOrInsert` / `getOrInsertComputed` 缺失时按规范补齐。

## 1.15.1

### Patch Changes

- c074418: 无障碍与主题化。
  
  - `UCheckTag` 与 `UCheckboxButton` 支持键盘操作：根元素带 `role="checkbox"` 与 `aria-checked`，可聚焦，`Enter` / `Space` 与点击等效切换。
  - `UDialog` 最大化/还原在系统开启「减弱动态效果」时直接就位，不再播放位移动画。
  - `UPopConfirm` 图标默认颜色由写死的 `#ffc107` 改为跟随主题 `warning` 色，暗色主题下不再突兀；传 `iconColor` 可恢复旧颜色。
  - `UTheme` 卡片的强调色、阴影、滚动条等写死颜色改为主题 token。
- c074418: `UCarousel` 开启 `autoplay` 时，指针悬停在轮播上暂停自动播放，移开后恢复；恢复时按完整 `interval` 重新计时，不会在移开瞬间立即切换。
- c074418: - 修复 `UTable` 竖向滚动时固定列按 DOM 顺序盖住表头与表脚的问题：表头/表脚层级高于固定列。
  - 修复 `UTable` 固定列阴影在滚动触达时瞬现瞬灭：阴影伪元素常驻，触达时只切换透明度并带过渡。
  - 修复 `UImagePreviewer` Ctrl/⌘+滚轮连续缩放时逐档过渡叠加导致的迟滞：连续缩放期间关闭过渡、逐档跟手，停止滚动后恢复。
  - `UCheckbox` 勾选与半选指示改为常驻渲染、按状态显隐，选中/半选切换时指示平滑过渡而非跳变。
- c074418: 补充高频组件的进出场与交互过渡。
  
  - `UBatchEdit` 编辑侧栏滑入淡入、收起淡出，收起完成后再释放占位列，不再瞬间消失；表单区改用快速淡入，不再等全局 250ms 淡入。
  - `UCollapse` 展开与 `UNav` 子菜单展开时内容随高度同步淡入，收起时同步淡出。
  - `UContextmenu` 子菜单开合改为纯淡入淡出，菜单项按压有轻微缩放反馈。
  - `UMultiSelect` 已选标签移除时淡出、相邻标签平滑收拢；`UTransfer` 列表项在两栏间移动与过滤增删带方向过渡与让位动画。
  - `UBadge` 角标出现/消失带缩放淡入淡出；角标定位改由 CSS 承担，不再在挂载时读取尺寸写内联 transform。
  - `UAlert` 关闭时淡出。
  - `UCodeEditor` 放大/退出放大增加进出场动画；退出动画进行中再次放大可直接回位。
  - `USegment` 滑块首次定位完成后才开始过渡，不再从左上角滑入。
  - `UFloatButton` 展开时方向按钮依次延迟出现，收起时不再保留逐项延迟。
  - `USelect` 打开下拉时触发器带聚焦反馈；`UTable` 行 hover/选中背景色平滑过渡；`ULayout` 分隔条拖拽中高亮；`UKanban` 拖拽时原位卡片有占位样式。

## 1.15.0

### Minor Changes

- 1e13ae3: 新增 `UChip` 与 `UChipGroup`，用于单行胶囊单选。`UChip` 的选中模型与 `URadio` 相同；`UChipGroup` 用 `items` 渲染一组纸片，`v-model` 为选中项的 value。选项不换行，超出容器宽度时在组内横向滚动。指针悬停在溢出的组上时，纵向滚轮直接横滚，不必按 Shift；滚到一端后，用不到的滚动量交给页面纵向滚动。鼠标按住并拖过一小段距离可横滚，松手不改变选中；短按仍会选中，被截断的纸片会先滚进可视区。
- 1e13ae3: 变更进出场动效，高频控件不再从零放大，共享过渡去掉过冲。
  
  - 复选框、单选框、输入框、多行文本和各类选择器的勾选或弹出不再使用 `zoom-in`。
  - `UTag` 出现时从 `scale(0.96)` 淡入，不再从 0 放大。
  - `fade-scale` 进入从 `scale 0.96`、离开到 `scale 0.98`，时长 200ms / 160ms，曲线改为 `cubic-bezier(0.23, 1, 0.32, 1)`。`slide-down` / `slide-up` 与 `zoom-in` 系列使用同一条曲线。主题 `easeOut` 同步为这条曲线。
  - `UDialog` 最大化改为 transform，不再动画宽高。`UDrawer` 离开使用同一条 ease-out。
  - `USegment` 选中滑块跟随选项滑动。`UTabs` 指示条跟随当前标签，标签内容不再交叉淡入淡出。
  - 导航子菜单展开可被中途打断。滚动条只动画 `transform` 与 `opacity`。表单错误提示不再回弹。`UTip` 从触发点缩放出现。
  - `prefers-reduced-motion: reduce` 时，`fade-scale`、`slide`、`zoom-in`、消息、通知和 AI 对话只保留透明度。

## 1.14.1

### Patch Changes

- 515a479: 修复 `UDrawer` 关闭动画期间再次打开会停在关闭状态的问题：点遮罩、关闭按钮或按 Esc 时 `v-model` 立刻同步为 `false`（原先等到滑出动画结束后才同步），退出动画期间把 `v-model` 再设为 `true` 会取消关闭并重新打开，此时不再误触发 `closed`。
- 515a479: 修复 `UDrawer` 打开期间面板 z-index 随插槽内容重渲染不断递增的问题：层级改为每次打开时取一次，面板改为相对视口定位，不再受父级定位上下文影响。关闭时面板滑出与遮罩淡出并行执行，`closed` 在两者都结束后触发。
- 54d3ddd: 修复 `UMultiSelect` 开启 `filterable` 时，模态弹框打开把焦点移入过滤输入框会连带展开下拉面板的问题：现在仅在键入过滤词时展开面板，点击输入框展开的行为不变。
- 09d7be1: 修复 `UMultiTreeSelect` 开启 `filterable` 时，模态弹框打开把焦点移入过滤输入框会连带展开下拉面板的问题；并修复面板懒渲染导致键入的首字符过滤条件丢失的问题，展开后会补一次过滤。

## 1.14.0

### Minor Changes

- 3a1fde8: `UDrawer` / `UDialog` 新增通用遮罩交互与无障碍行为：
  
  - 按 Esc 关闭：挂 `document` 级监听，不要求焦点位于遮罩上；新增 `closeOnEsc` prop（默认 `true`）。多层遮罩叠加时只关闭最上层。
  - 锁定 `body` 滚动：新增 `lockScroll` prop（默认 `true`；`UDialog` 仅 `modal` 时生效），打开时按滚动条宽度补偿 `padding-right` 防止页面右移，关闭或卸载后恢复原内联样式。
  - 焦点管理：打开时焦点移入面板（优先第一个可聚焦元素），`Tab` / `Shift+Tab` 在面板内循环，关闭后焦点回到打开前的元素。
  - 面板带 `role="dialog"`（`UDialog` 模态时带 `aria-modal="true"`），传 `title` 时用 `aria-labelledby` 关联标题。
  
  `UDialog` 顺带修复初始 `modelValue: true` 时不渲染的问题（现在直接展示，初始挂载不播进入动画）；其 Esc 关闭路径由遮罩 `keyup` 改为 document 级监听，遮罩不再带 `tabindex`。

### Patch Changes

- 8782736: 修复 `USlider` 在 Chrome 103 内核宿主上抛出 TypeError、区间滑块拖动失效的问题：内部改为先把偏移量映射为新数组再 `sort`，不再使用 Chrome 110 才支持的 `Array.prototype.toSorted`，行为与取值不变。

## 1.13.3

### Patch Changes

- 78645c3: 修复 `UDualNav` 左轨一级应用溢出时真实鼠标点击失效：应用按钮固定 `flex-shrink: 0`，波纹在 `mousedown` 时临时写入的 `overflow: hidden` 不再把按钮压缩到 0 高，图标不再消失、后续按钮不再位移，`click` 正确命中按钮并切换右栏。左轨一级应用过多时改为内部滚动并隐藏滚动条。
  
  修复 `vRipple` 把布尔 `true` 当作类名写入 `data-ripple-class` 的问题：仅非空字符串绑定值写入波纹类名；波纹回收在等待 `transitionend` 之外增加兜底定时器，避免内联 `overflow` / `position` 长时间残留。

## 1.13.2

### Patch Changes

- 19bd8f4: 变更 `UForm` 的「变更前」预览样式：由信息色块改为次级文字铺满整行，内嵌的 `UPalette` 预览缩小为 14px，不再撑高说明行。
- 6e111b6: 修复 `UPalette` 初始化与外部回显时把规范化后的颜色值（如 `#1890ff` 变为 `#1890FF`）写回模型，现在仅用户操作取色时回写。

## 1.13.1

### Patch Changes

- 8c20633: fix: select / tree-select 显式配置 labelKey 时 update:text 回发 `row[labelKey]` 原始取值；未配置 labelKey 时回发 labelTemplate 渲染结果，与展示文案一致

## 1.13.0

### Minor Changes

- c112768: feat(desktop): UEmpty 新增 `block` 属性撑满父容器并水平垂直居中；UTable `#empty` 插槽内置居中（自定义插槽内容不再需要自备居中容器）；UDrawer 新增 `size` 属性（左右方向为宽度、上下方向为高度，数字按 px）并默认走 `--u-drawer-size` 主题 token，默认插槽内容改由 `u-drawer__body` 容器承载并自带留白与滚动
- c112768: feat(desktop): USelect / UMultiSelect / UTreeSelect / UMultiTreeSelect 新增 `labelTemplate` 属性，选项展示文案支持 `{fieldKey}` 占位符按行字段插值（沿用 `o(option).get` 链式取值，支持嵌套路径），模板引用的字段未命中时整体回退 `row[labelKey]`；下拉选项、选中回显、已选标签、树节点文本与 `update:text` 回发统一渲染模板结果，filterable 对原始 label 与模板渲染结果任一 includes 命中即匹配。@veltra/utils 新增 `renderLabelTemplate` 工具函数

### Patch Changes

- 74b668e: refactor(deps): infinitable 转为对等依赖由宿主统一提供。@veltra/sheet 声明非可选 peer（`^0.2.2`）；@veltra/desktop 声明可选 peer（`peerDependenciesMeta.optional`），未安装 infinitable 时文件预览的电子表格预览按既有降级逻辑显示不可用，宿主不再被强制安装表格引擎，也避免宿主直连 infinitable 时出现双副本

## 1.12.1

### Patch Changes

- 9f80298: chore(deps): @veltra/ai 升级 markstream-vue ^2.0.19；@veltra/desktop 升级 infinitable ^0.1.8

## 1.12.0

### Minor Changes

- bd487ea: 新增 UImagePreviewer lightbox 图片预览组件并按需独立导出：src 支持 URL（http(s): / blob: / data:）与二进制（File / Blob / ArrayBuffer / Uint8Array），Ctrl/⌘+滚轮与工具按钮缩放、双击 100%/200% 切换、放大后拖拽平移，Esc / 遮罩 / 关闭按钮退出；modal=false 内嵌纯预览面供宿主自组框架。file-viewer 图片页改为复用该组件的适配层

## 1.11.0

### Minor Changes

- d32074a: 新增 AiButton 组件；file-viewer 画布跟随 UI 主题、精简样式与表签条布局

## 1.10.0

### Minor Changes

- b79cf33: USheet 缺省滚动条切换为引擎原生模式，scrollbar 扩为全形态透传（infinitable ^0.1.4）
  
  - @veltra/sheet：`SheetProps.scrollbar` 扩为 `boolean | ScrollbarOptions`（类型从 `infinitable/sheet` 导入）全形态透传；缺省从画布悬浮滚动条（true）改为原生档 `{ mode: 'native' }`——浏览器原生滚动条在独立 gutter 渲染（`scrollbar-gutter: stable`），不再遮挡最底行/最右列单元格；`scrollbar: false` 整体关闭语义不变（显式传 false 的宿主不受缺省切换影响）；`scrollbar: true` 与对象形态（`mode: 'canvas'` 回画布档，含 visibility / hideDelay / reserve 显示策略）按引擎语义透传。对象形态为构造期选项，引用更替触发网格重建（同 header / editors 的稳定引用约定，宿主勿在模板内联对象字面量）
  - @veltra/desktop：file-viewer 的 Excel/CSV 预览（SheetGrid readonly 直连）随 `infinitable` 升至 ^0.1.4 一并声明（fixed 组口径）；预览未显式配置 scrollbar，引擎缺省画布档行为不变
  - `infinitable` 依赖三处（@veltra/sheet / @veltra/desktop / playground）统一升至 ^0.1.4（原生滚动条模式所在版本线；版本号合入时序以上游 npm 发版为准）
- 75b9d4a: 删除 @veltra/sheet-core 包：模型 / 命令 / 公式 / IO / SheetGrid 全部直连 npm 包 infinitable（^0.1.3）
  
  - @veltra/sheet：peer 移除 `@veltra/sheet-core`，新增依赖 `infinitable@^0.1.3`；引擎符号从 `infinitable/sheet` 导入，公式注册表 API（registerFormulaFunction / listFormulaFunctions / formulaError）从 `infinitable` 主入口导入；函数面板与补全切换官方 FormulaFunctionInfo 形状（meta.params 为 `{ name, optional? }` 对象数组，分类口径以官方注册表为准，如 SUM 归「常用」）
  - @veltra/desktop：file-viewer 的 Excel/CSV 预览改经动态 `import('infinitable/sheet')`（infinitable 升 ^0.1.3，不再是 optional peer 降级场景）；smart-table 不变
  - 公式自定义函数注册形状：`registerFormulaFunction(name, { meta: { params: [{ name }], description }, impl })`（旧字符串数组 params 不再接受）
  - 上游配套：infinitable 0.1.3 新增导出 NumFmt / TypedEventEmitter / replaceWorkbookWithSnapshots（+SheetReplaceItem）

## 1.9.2

### Patch Changes

- c7c0ca8: 修复 FileViewer PDF 预览渲染缺陷，并按规范重构组件结构
  
  - 修复快速缩放/滚动时同一 canvas 并发渲染导致 pdfjs 抛错并向宿主误报 error 的问题
  - 新增 `pdfResourceUrl` 属性：指向随 dist 分发的 pdfjs 资源目录（`cmaps/`、`standard_fonts/`、`wasm/`，构建期自动拷贝到 `dist/components/file-viewer/previewers/`）即可启用中文 CMap 与 JPEG2000 解码；未传时行为不变
  - PDF 加载失败（URL 不可达、文件损坏、worker 被 CSP 拦截）不再停留加载态，显示错误态并触发 `error` 事件
  - 超大页面 × 高 dpr 渲染自动降采样，避免超出 Chrome canvas 上限静默白屏
  - 滑出可视窗口的 PDF 页自动释放渲染资源，长文档滚动不再内存常驻；fit-page 在容器 0 尺寸时不再误降为 50%；滚轮缩放按帧合批
  - file-viewer 拆分工具栏子组件，图片缩放/平移下沉至图片预览器并与其余格式统一缩放通路；预览器改为按 `src` 判断重载；样式全面接入主题 token 并补齐键盘焦点态

## 1.9.1

### Patch Changes

- 351dae9: - desktop: `u-input` 悬停出现清除图标时宽度跳动修复——`clearable` 时后缀容器恒渲染占位（复用既有 `min-width: 20px`），清除图标仍走 `zoom-in` 过渡，自定义 `#suffix` 表现不变；`clearable=false` 且无后缀内容时依旧不渲染后缀。补对应单测

## 1.9.0

### Minor Changes

- e1caa6c: 新增 13 个通用组件并全量导出注册：
  
  - 新增 UAnchor 锚点导航、UAlert 行内提示条、URate 评分组件
  - 新增 UAvatar 头像（含 UAvatarGroup）、UBackTop 回到顶部
  - 新增 UDivider 分割线、USpace 间距、USkeleton 骨架屏
  - 新增 UTransfer 双栏穿梭框、UCarousel 走马灯（含 UCarouselItem）
  - 新增 UTimePicker 时间选择器、UDescriptions 描述列表、UTimeline 时间线
  
  修复与内部优化：
  
  - 修复 UTimeline 末项贴底、圆点尾线对齐与 UAlert 图标对齐问题
  - 修复 UTimePicker 面板居中定位时序问题
  - variable-picker 空态适配 UEmpty 的 text prop
  - 20 个组件 defineOptions 名补 U 前缀；anchor / avatar / back-top / divider / skeleton / descriptions / time-picker / transfer / carousel 样式值收敛

## 1.8.5

### Patch Changes

- 7dfb997: file-viewer PDF 预览的 pdfium wasm 改为经 `@embedpdf/pdfium/pdfium.wasm?url` 随消费方构建产物本地分发，替换 jsdelivr CDN 默认地址，企业离线环境可正常渲染；同时修复 wasm 相对地址在 blob: worker 内无法解析导致的引擎静默初始化失败

## 1.8.4

### Patch Changes

- efcdf82: 选择类组件支持 `text` 兜底文案：`u-select` / `u-tree-select` / `u-cascade` 的 `modelValue` 未命中选项时（如回显数据对应的选项已被删除），展示 `text` 属性文案，避免露出不可读的编码。`update:text`（`u-select` / `u-tree-select`）规则：命中时发出 label、清空时发出 `undefined`；未命中且传了 `text` 时不发出（父级文案即事实来源），未传 `text` 时发出 `undefined`（与旧行为一致）；`readonly` 下一律不发出。`u-select` / `u-tree-select` 可直接 `v-model:text` 绑定冗余字段。

## 1.8.3

### Patch Changes

- 5ffafc3: 富文本编辑器图片支持选中与缩放编辑（参考 Lexical playground / Tiptap 交互）：点击图片显示选中描边与右下角缩放手柄，拖拽等比调整尺寸，Esc 取消选中，Backspace / Delete 删除选中图片。尺寸持久化到节点并随 HTML 序列化输出 `width` / `height` 属性，回显时保留；`disabled` / `readonly` 下不出现交互。

## 1.8.2

### Patch Changes

- 60e6cba: - 修复浮层（UDropdown / UTip 等）向上弹出时内容高度变化不再紧贴触发器的问题：usePop 监听浮层内容尺寸变化自动重新定位，select 搜索过滤后面板变矮仍保持贴住触发器

## 1.8.1

### Patch Changes

- c23b2c0: - 新增 UKanban 看板组件：列内卡片拖拽排序与跨列转移，v-model:columns 写回，支持 card / header / empty 插槽
  - URichTextEditor 支持图片：工具栏插入、粘贴与拖拽导入，新增 uploadImages 方法供外部上传后回写地址
  - 修复 UFormItem 错误态未压制表达式/代码/富文本编辑器描边的问题
  - 修复条件/表达式编辑器 disabled、readonly 归一成 false 后挡住 UForm 透传的问题
  - 修复表达式编辑器 IME 合成期间占位符不消失的问题
  - UAiChat 过程块改为本轮落定后才折叠，流式输出期间可继续回看工具调用

## 1.8.0

### Minor Changes

- dded37f: UBatchEdit 弹框模式保存交互优化：
  
  - 弹框内新增类操作（新增 / 插入 / 添加子级）底部新增「保存并继续」按钮：保存插入当前行后弹框保持打开，表单重置为初始默认值并推进插入点，可连续录入；原保存按钮行为不变（成功后关闭弹框）
  - 弹框模式不再响应 `Ctrl/Cmd + S` 保存快捷键，底部快捷键提示同步移除（仅保留 Esc 关闭），保存只能走底部按钮；面板模式快捷键行为不变
- fd81ee6: UCard 移除默认边框，卡片层次改由阴影与背景区分；`integrate` 模式同步清理冗余的 `border: none`。
- f40ea03: UExpressionEditor 聚焦光晕对齐库内输入类组件：`:focus-within` 时根节点在主色边框外叠加 `focus-ring` 光晕，并为边框色与阴影补上与 UInput 一致的过渡，hover / 聚焦切换不再生硬跳变。disabled / readonly 态不受影响。
- f40ea03: 变量面板与下拉浮层改进：
  
  - `UDropdown` 新增 `direction` / `alignment` props（默认 `bottom` / `start`，行为不变），底部停靠的输入场景可要求面板向上弹出
  - `UExpressionEditor` 变量选择面板按库内标准下拉形态重绘：边框 + 毛玻璃卡片、列表项对齐 select 尺寸范式、hover/键盘高亮改为浅色底（不再是主色底白字）、去除固定 `min-height`（短列表不再撑出大空面板）、面包屑改为面板头部、路径预览层级缩进改 CSS 驱动（移除 `└` 字符与内联样式）；同一页多个编辑器时键盘导航不再滚错列表（滚动定位改为面板内查找）。`UConditionEditor` 复用同一面板，同步受益
- f40ea03: UExpressionEditor 变量面板交互补全：
  
  - `@` 唤起的面板锚定在 `@` 字符附近（原先固定在编辑器左缘）；chip 重选面板继续锚定 chip
  - 内容为空时编辑器边框盒上方显示灰色提示「输入 @ 唤起变量面板」（独立于输入框之外，禁用/只读不显示）
  - 面板底部新增键盘操作提示条（↑↓ 选择 / → 展开 / ← 返回 / Enter 确认 / Esc 关闭，按模式自适应）
  - 逐级模式下分支项右侧展开箭头可点击进入下一级（`any` 模式点击行选中分支、点击箭头进下级）
  - 修复点击 chip 唤起重选面板后键盘无法导航：chip 的 mousedown 被 preventDefault 阻断了焦点转移，现打开面板时把焦点拉回编辑器
  - 修复 `↑` `↓` 导航抖动：高亮项滚动改为只滚面板列表自身，不再通过原生 `scrollIntoView` 连带滚动页面
- fd81ee6: UForm 只读态样式重做，解决表单项「粘连」的观感：
  
  - 行距修复：`gap` 原先经由 u-grid 内联样式写入（行距 0），CSS 只读覆盖从未生效；现改为表单级 CSS gap，只读态行距拉开为 `10px 12px`
  - 只读态 label 去背景色并退为次级文本色，值区域保留浅色底并新增圆角与上下内边距，各项独立成块
  - 非只读表单布局不变（gap `0 12px` 与原先一致）
- 00fcd3b: 选择类组件补齐远程搜索体验：
  
  - `TreeSelect` / `MultiTreeSelect` 的 `data` 支持传入函数 `(qs) => Promise<TreeData[]> | TreeData[]`，输入触发远程查询（200ms 防抖），初始以空串调用一次，此时 `filterable` 强制开启，与 `Select` / `MultiSelect` 的 `options` 函数形态对齐
  - 四个组件远程搜索期间在面板内显示加载态，请求返回空不再显示空白（`TreeSelect` 系由树内空态承接）
  - 远程请求加入竞态守卫，慢的旧响应不再覆盖新查询的结果

## 1.7.19

### Patch Changes

- a6b9b7f: UBatchEdit 恢复点击整行打开编辑/查看表单的能力：点击行或操作列「编辑/查看」按钮均可打开面板或弹框表单，再次点击当前行取消选中并关闭表单。
- 0177ab0: UExpressionEditor 移除变量 chip 的「×」删除按钮，统一通过点击 chip 重选面板更换变量；修复弹框内嵌套 u-scroll 时滚动内容 padding 被误命中导致样式异常的问题。

## 1.7.18

### Patch Changes

- 2bad4b6: UBatchEdit：编辑/查看入口改为操作列「编辑」按钮（点击行不再打开表单），操作列按钮顺序固定为「编辑 → 添加子级 → 删除 → 在上方插入 → 在下方插入」；只读模式操作列仅保留由 `update` 控制的「查看」入口。保存/删除增加重入保护，进行中重复触发（按钮连点或 `Ctrl/Cmd + S` 快捷键）被忽略。移除未消费的 `title` prop 与 `BatchEditFormStatus` 类型。

## 1.7.17

### Patch Changes

- ba032b3: - 树（Tree）：`checkStrictly` 此前只挡了父节点联动，取消勾选仍会级联清掉整棵子树。现在严格模式勾选父节点仍级联选中子节点，但取消勾选只作用于自身（子节点保持勾选）
  - 树（Tree）：严格模式下不再维护 `childrenCheckCount`，父节点不再因「有子节点被选中」显示半选态
  - 树（Tree）：按住 ctrl 点击勾选/取消勾选只切换该节点，不再向上冒泡连带切换祖先
  - 树（Tree）：`checkAll` 收敛进 `useCheck`，单次 `forest.dfs` 遍历并跳过 disabled 节点，合并为一次 `update:checked` 事件（原实现逐个根节点 `toggleCheck`，会重复触发事件与扁平化）
  - 多选树选择器（MultiTreeSelect）：透传 `check-strictly` / `check-on-click-node`，并补充交互测试

## 1.7.16

### Patch Changes

- a7fce56: - 表单（Form）与表格编辑器（TableEditor）：校验失败的输入类控件聚焦光晕统一转红，新增 `--u-focus-ring-danger` 组件 token（亮色取 `--u-color-danger-a-28`、暗色 `-a-35`，几何与 `--u-focus-ring` 一致）
  - 错误态下描边恒为 danger 色：显式压住控件 `:hover` 的 primary 描边（原按源序分胜负，悬浮错误控件时描边会回蓝）
  - 按钮（Button）：带有 type 的 text 变体支持波纹效果

## 1.7.15

### Patch Changes

- 2d6fc92: file-viewer 的 OFD 预览内核改为内置打包：`@veltra/ofd-core` 不再对外发版，从 optional peer 调整为 desktop 的 `devDependencies`（workspace 协议）并随包打包，下游无需安装，OFD 预览开箱即用。

## 1.7.14

### Patch Changes

- d0245d7: - 表格编辑器（TableEditor）：新增只读模式（`readonly` 下控件只读，操作列与空态「添加」不渲染）；表头列级错误指示（文字标红 + 感叹号气泡展示各行明细）；单元格校验（控件 `change` 懒触发）与 Enter/Tab 键盘导航；新增/复制行后自动聚焦新行首个可编辑单元格；取消编辑态/文本态二分，输入控件常驻渲染；单元格与表头渲染迁移至列 `render` / `nameRender` 通道，修复只读切换后单元格滞留纯文本，新增 `#header:key` 表头插槽
  - 批量编辑（BatchEdit）：表单支持弹框交互模式；透传根节点 attrs 并补齐弹框样式
  - 文件预览（FileViewer）：支持 OFD 文件预览（peer 依赖新增 `@veltra/ofd-core`，可选）
  - 文字提示（UTip）：新增 `type` 主题配色（primary/info/success/warning/danger，实色背景 + 白色文字）
  - 表格（Sheet）：新增 fx 按钮与分类函数弹框；引用选择与函数弹框期间保持目标格高亮
  - 公式内核（SheetCore）：新增公式函数分类元数据与求值上下文，补充 32 个公式函数

## 1.7.13

### Patch Changes

- 96c85e0: - 表格（Table）：列配置新增 `style` / `headerStyle`，支持设置表体/表头/表尾单元格 `color`、`fontSize` inline 样式；`headerStyle` 未指定时回退到 `style`（规则同 `headerAlign`）

## 1.7.12

### Patch Changes

- 3c78557: - 表单（Form）：移除 `field:change`，仅保留 `field:update`（model 任意写入）。表单项仍向外 emit 自身的 `change`
  - 批量编辑（BatchEdit）：同步移除 `field:change`
  - 表单上下文：从 `provideFormContext` / `injectFormContext` 移除 `handleFieldChange`
  - 表单（Form）：插槽列表身份改为「调用方 `:key` → 组件名+field+出现次序」，不再用 `field` 或空的 vnode key。`v-if` 抽掉中间字段时相邻控件不再复用实例；同一 `field` 出现多次也能各自独立渲染。`showModified` 的「变更前」改为未挂载 vnode 副本，避免与编辑控件抢实例

## 1.7.11

### Patch Changes

- 63fe4e2: - 按钮（Button）：不再注入默认 `aria-label="button"`，可访问名恢复为默认插槽文本，或调用方透传的 `aria-label`（纯图标按钮需自行传 `aria-label`）
  - 抽屉（Drawer）：补上 `title` 的标题栏渲染；`closed` 改为在抽屉与遮罩退出动画结束、节点已移除后触发（`close` 仍为点击时触发）；移除 `DrawerProps` 上并未生效的 `closable` 默认值
- 6b4a265: - 表单项（FormItem）：修复默认插槽经内部组件转发后没有更新路径的问题。父级重渲染时插槽控件不再冻结在首帧，动态绑定（`disabled`、透传属性等）与控件 `change` 拦截（`field:change`）均可正常更新

## 1.7.10

### Patch Changes

- c4a10f4: - 表单（Form）：拆分 `field:change` 与 `field:update`。`field:change` 改为仅由控件 `change` 触发（用户操作，参数透传控件参数，可用 `...args` 接收），`field:update` 监听 `model[field]` 更新（含编程写入与快速编辑回写）
  - 表单（Form）：新增 `showModified` / `modifiedLabel` / `initialModel`，开启后字段值与基准值不同时在控件下方展示「变更前」内容
  - 表单项（FormItem）：通过 `cloneVNode` 拦截内部控件 `change`，统一向上透出 `change` 事件
  - 批量编辑（BatchEdit）：适配 `field:change` / `field:update` 拆分

## 1.7.9

### Patch Changes

- 9f3c29a: - 新增 `UImageCropper` 图片裁剪组件：支持选区拖动与手柄调整、缩放平移旋转翻转、工具栏与实时预览、结果输出
  - 修复 image-cropper 预览区内容被裁剪变形的问题

## 1.7.8

### Patch Changes

- eeda5e0: - 级联选择器（Cascade）change 事件支持返回完整路径 fullLabel
  - 表格（Table）表头文字粗细调整为 bold

## 1.7.7

### Patch Changes

- 6dcd633: 日期范围选择器支持 change 事件与 dataType 属性

## 1.7.6

### Patch Changes

- code-editor 语言标识移至顶部工具栏，新增 zoomable 放大编辑（居中浮层、Esc 退出、复用同一 EditorView 实例）

## 1.7.5

### Patch Changes

- de7d7ef: 日期选择器支持 change 事件与 dataType 属性；disabledDate 回调增加第二个参数 raw（原生 Date 对象）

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

### Patch Changes

- faaefb5: tree: 新增 `checkOnClickNode` 属性，设为 `false` 后点击节点不再触发勾选，仅点击 checkbox 时勾选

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

### Patch Changes

- 5f634f1: URadioGroup 新增 `variant` 属性（`'default' | 'button'`，缺省 `'default'`）。`variant="button"` 时渲染为分段控件外观：整组为单一带边框圆角的壳，选项隐藏 radio 圆点，选中项以高亮背景区分。

## 1.6.6

### Patch Changes

- 312f590: expression-editor chip 阻止 mousedown 冒泡，避免弹框层级更新盖住重选面板

## 1.6.5

### Patch Changes

- 258f034: fix(desktop): 修复 messageConfirm 遮罩、容器与白底 z-index 层级不一致，确保高于先前弹层

## 1.6.4

### Patch Changes

- a249243: - `@veltra/sheet-core`：解耦 `SheetGrid` 等渲染层符号至独立子路径 `@veltra/sheet-core/grid`，避免主入口把 `@visactor/vtable` 类型图拉入无头 TS 程序；优化 xlsx 导入性能，只遍历有效 cells Map，并对超大空白格式格设置紧邻带限制，避免极端表格卡死。
  - `@veltra/sheet`：适配 `@veltra/sheet-core/grid` 导出与 xlsx 导入选项。
  - `@veltra/desktop`：file-viewer 动态导入适配 `@veltra/sheet-core/grid`。

## 1.6.3

### Patch Changes

- dec95c9: 优化 `UCollapseItem`：`#header` 插槽仅自定义标题文本区域，右侧展开图标始终保留并受活动状态控制旋转。

## 1.6.2

### Patch Changes

- 2de2112: - 修复 UPalette 对非 `#RRGGBB` 颜色（xlsx 8 位 ARGB、`rgb()` 等）解析错误导致圆形指示器不显示绑定颜色的问题；sheet-core 导入时将 8 位 ARGB 归一为 `#RRGGBB`
  - UNumberInput：步进值为 1 时不再播放数字滚动动画
  - 修复报表数据预览使用未提交的旧 SQL 导致取数为空的问题（预览前自动落草稿）

## 1.6.1

### Patch Changes

- c6d181d: 修复表格列宽分配结果污染用户列配置，导致列森林重建后列宽被永久锁定、容器变窄时出现横向滚动条的问题。

## 1.6.0

### Minor Changes

- 14cdce4: UCollapseItem 新增 `destroyOnCollapse` 属性，折叠后卸载内容 DOM；UButton 优化 text/plain 样式涟漪与边框。
- b1d6b24: UAiChat 工具渲染新增 `renderTo: 'panel'`：工具的 `render` 组件可展示在对话区右侧的侧边面板中（新调用自动打开聚焦，工具卡片仅留「查看面板」入口可切回历史调用），适合后台页面、表单、图表、列表等大交互区工具；`ChatTool.panelWidth` 可指定该工具面板的默认宽度（缺省 420px）。面板与会话区布局基于 `ULayout` 分列，宽度支持拖拽调节。

  `ULayout` 新增 `colMinSizes` 属性（按列约束 resizable 拖拽的最小宽度）与 `resize-start` / `resize-end` 事件；程序化变更 `cols` 时拖拽手柄位置同步更新。

## 1.5.0

### Minor Changes

- 9aa6c0c: 右键菜单增强 + 行列头菜单：

  - `@veltra/desktop` `ContextmenuItem` 新增 `divider` / `render` / `keepOpen`；导出
    `ContextmenuRootDIKey` 供内嵌组件主动关闭菜单
  - `@veltra/sheet` 行号/列头右键独立菜单（插入上下/左右 + 删除 + 冻结/取消冻结）；
    body 插入行/列改为菜单内嵌 `UNumberInput`（默认 N = 选区覆盖行/列数），不再弹独立面板
  - 修复 `deleteRows` / `deleteCols` undo 不还原删除区间内单元格数据的问题
    （`prepareDeletedCellPatches` + undo 在反向结构之后恢复）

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

### Patch Changes

- 34dca61: xlsx 导入性能与交互反馈优化：

  - **解析提速**（`core/io/import.ts`）：hucre 稠密行数组空槽快速跳过 + 表格尺寸按实际使用范围收敛。实测 196 sheet / 75 万格预算套表：解析 110s → 3.5s；含「全选设边框」残留（整表 13327 行 × 16384 列空白格式格）的 sheet 不再把渲染尺寸撑到 Excel 极限，切换 30s → 0.3s
  - **解析移入 Web Worker**（`vue/popups/import.worker.ts`）：选文件后主线程空闲（loading 动画正常转、页面可交互），解析完成才弹确认框；worker 不可用（构造失败/加载失败）自动降级主线程解析
  - **交互反馈**：解析期经 provide/inject 状态在 grid 容器挂 desktop `v-loading`；replaceWorkbook 前「正在导入…」常驻提示（try/catch/finally 兜底，失败明确报错）；等首帧渲染完成再报「导入完成」（导入后立即点单元格/滚动不再撞上 vrender 渲染任务，实测 3~5s → 16ms）
  - **desktop message-confirm**：根元素补基础 `transition`——Vue transition-group 检测不到根过渡时 after-leave 同步触发，弹窗关闭动画被 onClosed 同步重活阻塞（点击后卡 1.6s 才关）

## 1.4.0

### Patch Changes

- 394ea96: UCollapse 视觉改为边框卡片风格（对齐 AI tool-call），默认展开图标改为 ArrowDown 并旋转 180°；移除 collapse 专用 mix/theme token。`UCollapseItem` 支持独立 `v-model`；`UAiChat` tool-call 卡片直接复用独立 `UCollapseItem`，去掉重复的卡片壳与 chevron 样式。
- Updated dependencies [394ea96]
  - @veltra/styles@1.4.0
  - @veltra/directives@1.4.0
  - @veltra/utils@1.4.0
  - @veltra/compositions@1.4.0
  - @veltra/icons@1.4.0

## 1.3.10

### Patch Changes

- ffb6756: 修复 AutoComplete 下拉选项在暗色主题下高亮/选中态对比度严重不足（文字不可读）的问题，交互态颜色改用随主题适配的 `--u-nav-hover-*` / `--u-nav-active-*` 变量；同时修复手动关闭面板后再次输入时下拉面板不重新展开的问题。
- Updated dependencies [6308e5b]
  - @veltra/styles@1.3.10
  - @veltra/directives@1.3.10
  - @veltra/utils@1.3.10
  - @veltra/compositions@1.3.10
  - @veltra/icons@1.3.10

## 1.3.9

### Patch Changes

- Updated dependencies [b7fe083]
  - @veltra/compositions@1.3.9
  - @veltra/styles@1.3.9
  - @veltra/directives@1.3.9
  - @veltra/utils@1.3.9
  - @veltra/icons@1.3.9

## 1.3.8

### Patch Changes

- a80a9b3: `USelect` / `UTreeSelect` 移除 `text` prop 与 `v-model:text`。展示文案仅由选项/`data` 推导，并通过单向 `@update:text` 通知父级同步冗余字段。

  迁移：`v-model:text="form.text"` → `@update:text="form.text = $event"`。

  - @veltra/utils@1.3.8
  - @veltra/styles@1.3.8
  - @veltra/compositions@1.3.8
  - @veltra/directives@1.3.8
  - @veltra/icons@1.3.8

## 1.3.7

### Patch Changes

- Updated dependencies [afd1656]
  - @veltra/styles@1.3.7
  - @veltra/directives@1.3.7
  - @veltra/utils@1.3.7
  - @veltra/compositions@1.3.7
  - @veltra/icons@1.3.7

## 1.3.6

### Patch Changes

- dc550a4: 统一选择器交互：Select、MultiSelect、TreeSelect、MultiTreeSelect 的查询过滤与输入创建从下拉面板迁移到触发输入框

  - Select/TreeSelect：`filterable` 时触发输入框可直接输入过滤，`creatable` 时回车创建；面板展开时已选标签降级为占位提示，点击输入区域不再收起面板；选中后立即恢复显示选中值，不再等待面板关闭动画；非查询态下触发输入框保持只读防误输入
  - MultiSelect/MultiTreeSelect：`filterable` 时触发器内嵌输入框，支持输入过滤、回车创建（MultiSelect），勾选后保持输入焦点
  - 修复创建选项临时项在精确匹配后残留的问题；已创建选项并入过滤数据源参与匹配，多次创建不再互相覆盖
  - @veltra/utils@1.3.6
  - @veltra/styles@1.3.6
  - @veltra/compositions@1.3.6
  - @veltra/directives@1.3.6
  - @veltra/icons@1.3.6

## 1.3.5

### Patch Changes

- e9b830d: 修复 Tree `disabledNode` 在节点 `children` 未挂载时调用的问题，改为整棵树构建完成后再判定 disabled
  - @veltra/utils@1.3.5
  - @veltra/styles@1.3.5
  - @veltra/compositions@1.3.5
  - @veltra/directives@1.3.5
  - @veltra/icons@1.3.5

## 1.3.4

### Patch Changes

- Updated dependencies [b9e0bd1]
  - @veltra/compositions@1.3.4
  - @veltra/styles@1.3.4
  - @veltra/directives@1.3.4
  - @veltra/utils@1.3.4
  - @veltra/icons@1.3.4

## 1.3.3

### Patch Changes

- 4d301d3: 重构 messageConfirm / notification 命令式 API：统一容器渲染与实例生命周期，导出由 MessageConfirm / Notification 调整为 camelCase
  - @veltra/utils@1.3.3
  - @veltra/styles@1.3.3
  - @veltra/compositions@1.3.3
  - @veltra/directives@1.3.3
  - @veltra/icons@1.3.3

## 1.3.2

### Patch Changes

- 8c8c459: UTip 新增 showDelay 弹出延时配置；UFormItem tips 默认延迟 500ms 弹出
  - @veltra/utils@1.3.2
  - @veltra/styles@1.3.2
  - @veltra/compositions@1.3.2
  - @veltra/directives@1.3.2
  - @veltra/icons@1.3.2

## 1.3.1

### Patch Changes

- 65440e7: UCodeEditor 新增 `markdown` 语言高亮支持（按需加载 `@codemirror/lang-markdown`）。
- f6c2fc6: 优化默认主题视觉细节：圆角阶梯从 4/6/8 调整为 6/8/12（对齐 Tailwind rounded-md/lg/xl）；卡片内边距收紧为 8/12/16 并使用 12px 圆角（新增 `--u-card-radius` token）；区分结构边框与控件描边（light 控件描边加深为 `#d4d4d8`，dark 整体提亮），修复 hero 主题 muted 边框透明、glass 主题亮色边框不可见的问题；焦点环统一使用 `--u-focus-ring` token（breadcrumb、condition-editor、rich-text-editor），并修复 button plain/text 变体覆盖焦点环的层叠问题。
- Updated dependencies [f6c2fc6]
  - @veltra/styles@1.3.1
  - @veltra/directives@1.3.1
  - @veltra/utils@1.3.1
  - @veltra/compositions@1.3.1
  - @veltra/icons@1.3.1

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

- Updated dependencies [db6c574]
  - @veltra/styles@1.3.0
  - @veltra/directives@1.3.0
  - @veltra/utils@1.3.0
  - @veltra/compositions@1.3.0
  - @veltra/icons@1.3.0

## 1.2.34

### Patch Changes

- Updated dependencies [24c7801]
  - @veltra/icons@1.2.34
  - @veltra/utils@1.2.34
  - @veltra/styles@1.2.34
  - @veltra/compositions@1.2.34
  - @veltra/directives@1.2.34

## 1.2.33

### Patch Changes

- edc77de: 新增 UGroupNav 分组导航组件；UDualNav 支持 labeled 左轨变体
  - @veltra/utils@1.2.33
  - @veltra/styles@1.2.33
  - @veltra/compositions@1.2.33
  - @veltra/directives@1.2.33
  - @veltra/icons@1.2.33

## 1.2.32

### Patch Changes

- 1f2fed5: UCodeEditor 新增 bash / powershell 语言支持
  - @veltra/utils@1.2.32
  - @veltra/styles@1.2.32
  - @veltra/compositions@1.2.32
  - @veltra/directives@1.2.32
  - @veltra/icons@1.2.32

## 1.2.31

### Patch Changes

- cb56cd2: BatchEdit 新增 create / create-prev / create-next / create-child 事件，表单插槽暴露 parentRow 与 formActionType；修复 createChild 动态权限判断应基于父级行
  - @veltra/utils@1.2.31
  - @veltra/styles@1.2.31
  - @veltra/compositions@1.2.31
  - @veltra/directives@1.2.31
  - @veltra/icons@1.2.31

## 1.2.30

### Patch Changes

- 1b6fe3d: 修复 GridInput 设置分隔符后 modelValue 回显不显示的问题
  - @veltra/utils@1.2.30
  - @veltra/styles@1.2.30
  - @veltra/compositions@1.2.30
  - @veltra/directives@1.2.30
  - @veltra/icons@1.2.30

## 1.2.29

### Patch Changes

- d78f26d: UCodeEditor 新增 SpEL 语言支持（语法高亮与基础补全），单语言时右上角展示语言名称标签
  - @veltra/utils@1.2.29
  - @veltra/styles@1.2.29
  - @veltra/compositions@1.2.29
  - @veltra/directives@1.2.29
  - @veltra/icons@1.2.29

## 1.2.28

### Patch Changes

- 8382acd: 修复 GridInput 无法输入 0 的问题，并正确实现 zero 开关（验证码可开、组织编码结构可关）
  - @veltra/utils@1.2.28
  - @veltra/styles@1.2.28
  - @veltra/compositions@1.2.28
  - @veltra/directives@1.2.28
  - @veltra/icons@1.2.28

## 1.2.27

### Patch Changes

- 42d2014: 修复 NumberRangeInput 输入过程中交叉约束过早改写另一侧；优化 BatchEdit 保存按钮、新增后表单重置与 Escape 关闭行为
  - @veltra/utils@1.2.27
  - @veltra/styles@1.2.27
  - @veltra/compositions@1.2.27
  - @veltra/directives@1.2.27
  - @veltra/icons@1.2.27

## 1.2.26

### Patch Changes

- b8b9816: fix(table): fixed 列未设 width 时不再参与剩余宽度均分
  - @veltra/utils@1.2.26
  - @veltra/styles@1.2.26
  - @veltra/compositions@1.2.26
  - @veltra/directives@1.2.26
  - @veltra/icons@1.2.26

## 1.2.25

### Patch Changes

- e6a0721: UCodeEditor：`language` 改为 `langs` + `v-model:lang`，新增 prefix/suffix 外壳；表单组件统一用 `fieldKey` 处理 label/value 字段名
- Updated dependencies [e6a0721]
  - @veltra/utils@1.2.25
  - @veltra/compositions@1.2.25
  - @veltra/directives@1.2.25
  - @veltra/styles@1.2.25
  - @veltra/icons@1.2.25

## 1.2.24

### Patch Changes

- 08ea34b: 修复 Select 清空时未重置选中索引和显示标签的问题
  - @veltra/utils@1.2.24
  - @veltra/styles@1.2.24
  - @veltra/compositions@1.2.24
  - @veltra/directives@1.2.24
  - @veltra/icons@1.2.24

## 1.2.23

### Patch Changes

- 56355a2: 主题系统新增 color-a alpha token 与组件混合色 token，统一替换组件内 color-mix；导航子菜单改用 has-active 类替代 :has 选择器
  - @veltra/utils@1.2.23
  - @veltra/styles@1.2.23
  - @veltra/compositions@1.2.23
  - @veltra/directives@1.2.23
  - @veltra/icons@1.2.23

## 1.2.22

### Patch Changes

- b9ee60a: 表单控件正确透传 attrs（inheritAttrs: false + v-bind="$attrs"），并移除 UFormItem viewer 冗余样式
  - @veltra/utils@1.2.22
  - @veltra/styles@1.2.22
  - @veltra/compositions@1.2.22
  - @veltra/directives@1.2.22
  - @veltra/icons@1.2.22

## 1.2.21

### Patch Changes

- 0761b2c: UForm 默认栅格间距设为 0 12px；UFormItem 必填星号增加右侧间距
  - @veltra/utils@1.2.21
  - @veltra/styles@1.2.21
  - @veltra/compositions@1.2.21
  - @veltra/directives@1.2.21
  - @veltra/icons@1.2.21

## 1.2.20

### Patch Changes

- f028c42: UForm / UFormItem 支持 labelPosition 属性，可设置标签在顶部或左侧显示
  - @veltra/utils@1.2.20
  - @veltra/styles@1.2.20
  - @veltra/compositions@1.2.20
  - @veltra/directives@1.2.20
  - @veltra/icons@1.2.20

## 1.2.19

### Patch Changes

- 12b276a: UCodeEditor 语言包改为按需加载
  - @veltra/utils@1.2.19
  - @veltra/styles@1.2.19
  - @veltra/compositions@1.2.19
  - @veltra/directives@1.2.19
  - @veltra/icons@1.2.19

## 1.2.18

### Patch Changes

- b721a2a: 修复 UCodeEditor 切换语言后无语法高亮与补全
  - @veltra/utils@1.2.18
  - @veltra/styles@1.2.18
  - @veltra/compositions@1.2.18
  - @veltra/directives@1.2.18
  - @veltra/icons@1.2.18

## 1.2.17

### Patch Changes

- ebfeb42: 将 @codemirror/\* 打包进 @veltra/desktop 产物，下游无需安装 codemirror，避免多实例版本冲突
  - @veltra/utils@1.2.17
  - @veltra/styles@1.2.17
  - @veltra/compositions@1.2.17
  - @veltra/directives@1.2.17
  - @veltra/icons@1.2.17

## 1.2.16

### Patch Changes

- 77e1e10: 隐藏 layout 组件分割条的背景色
  - @veltra/utils@1.2.16
  - @veltra/styles@1.2.16
  - @veltra/compositions@1.2.16
  - @veltra/directives@1.2.16
  - @veltra/icons@1.2.16

## 1.2.15

### Patch Changes

- b8b8b22: 将 @codemirror/\* 依赖锁定为精确版本，避免下游项目版本漂移导致运行时错误。
  - @veltra/utils@1.2.15
  - @veltra/styles@1.2.15
  - @veltra/compositions@1.2.15
  - @veltra/directives@1.2.15
  - @veltra/icons@1.2.15

## 1.2.14

### Patch Changes

- Updated dependencies [457b117]
  - @veltra/styles@1.2.14
  - @veltra/directives@1.2.14
  - @veltra/utils@1.2.14
  - @veltra/compositions@1.2.14
  - @veltra/icons@1.2.14

## 1.2.13

### Patch Changes

- 1994c46: 修正 Action、FormItem 组件名称引用，将 build 脚本从 package.json 迁移至 vite.config.ts
  - @veltra/utils@1.2.13
  - @veltra/styles@1.2.13
  - @veltra/compositions@1.2.13
  - @veltra/directives@1.2.13
  - @veltra/icons@1.2.13

## 1.2.12

### Patch Changes

- aaf1ee4: - 表单相关图标重命名为 `form-*` 前缀，避免与通用图标命名冲突
  - 同步更新 desktop 组件与 playground 图标引用
  - @veltra/utils@1.2.12
  - @veltra/styles@1.2.12
  - @veltra/compositions@1.2.12
  - @veltra/directives@1.2.12
  - @veltra/icons@1.2.12

## 1.2.11

### Patch Changes

- 629843e: - Cascade 新增 `showFullPath` 属性，支持仅展示/提交叶子节点
  - 修正 UForm 组件注册名称
  - 升级 @cat-kit peer 依赖至 1.1.8
  - @veltra/utils@1.2.11
  - @veltra/styles@1.2.11
  - @veltra/compositions@1.2.11
  - @veltra/directives@1.2.11
  - @veltra/icons@1.2.11

## 1.2.10

### Patch Changes

- 82c85d7: 修复 batch-edit 切换编辑行时表单未正确重置、model 同步时机过早导致初始状态丢失的问题。
  - @veltra/utils@1.2.10
  - @veltra/styles@1.2.10
  - @veltra/compositions@1.2.10
  - @veltra/directives@1.2.10
  - @veltra/icons@1.2.10

## 1.2.9

### Patch Changes

- 50be447: 修复 batch-edit 切换编辑行时表单状态被提前重置的问题；form 插槽改为标准 slot 透传。
  - @veltra/utils@1.2.9
  - @veltra/styles@1.2.9
  - @veltra/compositions@1.2.9
  - @veltra/directives@1.2.9
  - @veltra/icons@1.2.9

## 1.2.8

### Patch Changes

- 92edbbe: 修复 batch-edit quick 模式下表单条件字段无法响应当前编辑行的问题：表单改由 `model` 中转实时写回 `row.data`，所有模式均回填 model。
  - @veltra/utils@1.2.8
  - @veltra/styles@1.2.8
  - @veltra/compositions@1.2.8
  - @veltra/directives@1.2.8
  - @veltra/icons@1.2.8

## 1.2.7

### Patch Changes

- 2829efc: - UDualNav: 点击左轨应用时默认跳转该应用下首个叶子节点路径
  - UDualNav: 移除导航默认外边框线条与右栏 header 下方分隔线
  - @veltra/utils@1.2.7
  - @veltra/styles@1.2.7
  - @veltra/compositions@1.2.7
  - @veltra/directives@1.2.7
  - @veltra/icons@1.2.7

## 1.2.6

### Patch Changes

- c41e665: - ULoading: 重构加载类型枚举为 `dual-ring` / `dot` / `ring` / `bars`，默认值改为 `dual-ring`（breaking：移除 `classic` / `line` / `spinner` / `morph`）
  - UDualNav: 左轨应用项增加 tooltip 展示描述、`selected` 选中态样式，并接入 ripple 指令
  - @veltra/utils@1.2.6
  - @veltra/styles@1.2.6
  - @veltra/compositions@1.2.6
  - @veltra/directives@1.2.6
  - @veltra/icons@1.2.6

## 1.2.5

### Patch Changes

- 53d024d: - 将 UMenu 重命名为 UNav，新增 UDualNav 双栏导航组件
  - 优化 UBatchEdit 功能特性与交互
  - 更新 VeltraDesktopUIResolver 以支持导航组件重命名
  - 合并 playground 为统一预览应用
  - @veltra/utils@1.2.5
  - @veltra/styles@1.2.5
  - @veltra/compositions@1.2.5
  - @veltra/directives@1.2.5
  - @veltra/icons@1.2.5

## 1.2.4

### Patch Changes

- 1f8785d: 修复表格 `columns` 为空时注入占位列导致 cell key 为 NaN 的 Vue 警告。
  - @veltra/utils@1.2.4
  - @veltra/styles@1.2.4
  - @veltra/compositions@1.2.4
  - @veltra/directives@1.2.4
  - @veltra/icons@1.2.4

## 1.2.3

### Patch Changes

- Updated dependencies [141a90b]
  - @veltra/icons@1.2.3
  - @veltra/utils@1.2.3
  - @veltra/styles@1.2.3
  - @veltra/compositions@1.2.3
  - @veltra/directives@1.2.3

## 1.2.2

### Patch Changes

- 1f8fbd7: `UForm.validate` 校验失败后自动滚动到首个错误项的 `error-text` 元素。
  - @veltra/utils@1.2.2
  - @veltra/styles@1.2.2
  - @veltra/compositions@1.2.2
  - @veltra/directives@1.2.2
  - @veltra/icons@1.2.2

## 1.2.1

### Patch Changes

- acadad3: 将表单字段校验规则与通用属性类型上移至 `@veltra/utils.FormComponentProps`，删除 `@veltra/desktop` 中的 `form-field` 类型。
- Updated dependencies [acadad3]
  - @veltra/utils@1.2.1
  - @veltra/compositions@1.2.1
  - @veltra/directives@1.2.1
  - @veltra/styles@1.2.1
  - @veltra/icons@1.2.1

## 1.2.0

### Minor Changes

- a9b9eff: 重构表单体系：移除 `IFormModel` / `dynamic-form-model`，`UForm` 改为使用 `Record` 数据模型；校验逻辑下沉至 `form-item` 与各表单控件 `rules` 属性；从 `@veltra/utils` 移除 `validate` 导出及相关类型。

### Patch Changes

- Updated dependencies [a9b9eff]
  - @veltra/utils@1.2.0
  - @veltra/compositions@1.2.0
  - @veltra/directives@1.2.0
  - @veltra/styles@1.2.0
  - @veltra/icons@1.2.0

## 1.1.36

### Patch Changes

- 25259dd: 修复 Dialog 最大化过渡时的临时高度清除逻辑，并在 Loading 组件中新增 morph 动画类型并重构部分动画效果。
  - @veltra/utils@1.1.36
  - @veltra/styles@1.1.36
  - @veltra/compositions@1.1.36
  - @veltra/directives@1.1.36
  - @veltra/icons@1.1.36

## 1.1.35

### Patch Changes

- 08fc992: Dialog: 新增 `transition` 属性支持自定义过渡动画，默认使用 `fade-scale`（macOS 风格平滑缩放），清理未使用的模板引用；新增 `fade-scale` 过渡样式。
- Updated dependencies [08fc992]
  - @veltra/styles@1.1.35
  - @veltra/directives@1.1.35
  - @veltra/utils@1.1.35
  - @veltra/compositions@1.1.35
  - @veltra/icons@1.1.35

## 1.1.34

### Patch Changes

- ec5375a: fix(table): 修复 tree 模式下行缩进计算错误
  - @veltra/utils@1.1.34
  - @veltra/styles@1.1.34
  - @veltra/compositions@1.1.34
  - @veltra/directives@1.1.34
  - @veltra/icons@1.1.34

## 1.1.33

### Patch Changes

- b029d8b: fix(desktop): 表格列宽分配逻辑，显式指定 width 的列不参与剩余宽度均分
  - @veltra/utils@1.1.33
  - @veltra/styles@1.1.33
  - @veltra/compositions@1.1.33
  - @veltra/directives@1.1.33
  - @veltra/icons@1.1.33

## 1.1.32

### Patch Changes

- 003cc7b: contextmenu 支持子菜单嵌套与图标列对齐
  - @veltra/utils@1.1.32
  - @veltra/styles@1.1.32
  - @veltra/compositions@1.1.32
  - @veltra/directives@1.1.32
  - @veltra/icons@1.1.32

## 1.1.31

### Patch Changes

- c6da8e9: context-menu 组件外层包裹 Teleport to body，确保菜单不受父容器 overflow/z-index 影响
  - @veltra/utils@1.1.31
  - @veltra/styles@1.1.31
  - @veltra/compositions@1.1.31
  - @veltra/directives@1.1.31
  - @veltra/icons@1.1.31

## 1.1.30

### Patch Changes

- 8f2a4fc: 补全 tabs 默认插槽 defineSlots 类型声明及 slot props index 属性
  - @veltra/utils@1.1.30
  - @veltra/styles@1.1.30
  - @veltra/compositions@1.1.30
  - @veltra/directives@1.1.30
  - @veltra/icons@1.1.30

## 1.1.29

### Patch Changes

- 79170a5: tabs 组件 item 插槽从动态具名插槽改为默认插槽，slot props 为 { item, index }
  - @veltra/utils@1.1.29
  - @veltra/styles@1.1.29
  - @veltra/compositions@1.1.29
  - @veltra/directives@1.1.29
  - @veltra/icons@1.1.29

## 1.1.28

### Patch Changes

- 9fd24ea: 放宽 IFormModel 对外方法类型，UBatchEdit 泛型对齐 IFormModel，修复具体 FormModel 实例无法传给 batch-edit 的类型错误
  - @veltra/utils@1.1.28
  - @veltra/styles@1.1.28
  - @veltra/compositions@1.1.28
  - @veltra/directives@1.1.28
  - @veltra/icons@1.1.28

## 1.1.27

### Patch Changes

- eb09b60: 收紧 FormModel 泛型约束为 FormModelField
  - @veltra/utils@1.1.27
  - @veltra/styles@1.1.27
  - @veltra/compositions@1.1.27
  - @veltra/directives@1.1.27
  - @veltra/icons@1.1.27

## 1.1.26

### Patch Changes

- Updated dependencies [7ef551a]
  - @veltra/styles@1.1.26
  - @veltra/directives@1.1.26
  - @veltra/utils@1.1.26
  - @veltra/compositions@1.1.26
  - @veltra/icons@1.1.26

## 1.1.25

### Patch Changes

- 9231b2c: 优化 FormModel 泛型定义，支持嵌套属性类型推导，并更新相关 Playground 演示与技能文档。
  - @veltra/utils@1.1.25
  - @veltra/styles@1.1.25
  - @veltra/compositions@1.1.25
  - @veltra/directives@1.1.25
  - @veltra/icons@1.1.25

## 1.1.24

### Patch Changes

- Updated dependencies [767edb6]
  - @veltra/styles@1.1.24
  - @veltra/directives@1.1.24
  - @veltra/utils@1.1.24
  - @veltra/compositions@1.1.24
  - @veltra/icons@1.1.24

## 1.1.23

### Patch Changes

- 7244329: feat(password-input): 悬停显示清除按钮并与明文切换共存
  - @veltra/utils@1.1.23
  - @veltra/styles@1.1.23
  - @veltra/compositions@1.1.23
  - @veltra/directives@1.1.23
  - @veltra/icons@1.1.23

## 1.1.22

### Patch Changes

- cdb5a75: - Collapse：移除 `bordered` 模式，优化默认视觉样式
  - Table：避免对已 reactive 的列配置重复 shallowReactive 包裹
  - 提升 `@cat-kit/core`、`@cat-kit/fe` peer 最低版本至 1.1.5
  - @veltra/utils@1.1.22
  - @veltra/styles@1.1.22
  - @veltra/compositions@1.1.22
  - @veltra/directives@1.1.22
  - @veltra/icons@1.1.22

## 1.1.21

### Patch Changes

- 312a212: fix(desktop): remove redundant u-scroll container in pdf-previewer that breaks page panning and virtual scrolling
  - @veltra/utils@1.1.21
  - @veltra/styles@1.1.21
  - @veltra/compositions@1.1.21
  - @veltra/directives@1.1.21
  - @veltra/icons@1.1.21

## 1.1.20

### Patch Changes

- f5dc83c: fix(desktop): 修复 scroll 组件滚动条无法滚动到底部的 bug，重构并精简了滚动计算逻辑。
  - @veltra/utils@1.1.20
  - @veltra/styles@1.1.20
  - @veltra/compositions@1.1.20
  - @veltra/directives@1.1.20
  - @veltra/icons@1.1.20

## 1.1.19

### Patch Changes

- Updated dependencies [e63faf1]
  - @veltra/styles@1.1.19
  - @veltra/directives@1.1.19
  - @veltra/utils@1.1.19
  - @veltra/compositions@1.1.19
  - @veltra/icons@1.1.19

## 1.1.18

### Patch Changes

- 503ad2b: 重构条件编辑器数据模型与求值机制；@cat-kit/\* 依赖结构调整为 peerDependencies；各类构建配置与类型修复
- Updated dependencies [503ad2b]
  - @veltra/utils@1.1.18
  - @veltra/styles@1.1.18
  - @veltra/compositions@1.1.18
  - @veltra/directives@1.1.18
  - @veltra/icons@1.1.18

## 1.1.17

### Patch Changes

- Updated dependencies [5bd35b3]
  - @veltra/styles@1.1.17
  - @veltra/directives@1.1.17
  - @veltra/utils@1.1.17
  - @veltra/compositions@1.1.17
  - @veltra/icons@1.1.17

## 1.1.16

### Patch Changes

- ab50e27: 移除 `theme` 子路径中不再推荐对外使用的 `component-css-vars` 重导出；修正 `anime` → `transitions` 引用路径
- Updated dependencies [ab50e27]
  - @veltra/styles@1.1.16
  - @veltra/directives@1.1.16
  - @veltra/utils@1.1.16
  - @veltra/compositions@1.1.16
  - @veltra/icons@1.1.16

## 1.1.15

### Patch Changes

- Updated dependencies [696fdb8]
  - @veltra/icons@1.1.15
  - @veltra/utils@1.1.15
  - @veltra/styles@1.1.15
  - @veltra/compositions@1.1.15
  - @veltra/directives@1.1.15

## 1.1.14

### Patch Changes

- 429d393: BatchEdit: 修复 layout rows 属性为 minmax(0, 1fr) 避免内容溢出；修正 CSS 高度与溢出规则
  - @veltra/utils@1.1.14
  - @veltra/styles@1.1.14
  - @veltra/compositions@1.1.14
  - @veltra/directives@1.1.14
  - @veltra/icons@1.1.14

## 1.1.13

### Patch Changes

- 139b672: Scroll: 新增 scrollbar 始终可见选项，优化滚动性能
  FileViewer: 新增 PDF 视口滚动同步与缩放桥接组件，改进图像预览
  - @veltra/utils@1.1.13
  - @veltra/styles@1.1.13
  - @veltra/compositions@1.1.13
  - @veltra/directives@1.1.13
  - @veltra/icons@1.1.13

## 1.1.12

### Patch Changes

- df8bd87: 修复 Collapse 标题颜色引用错误，改用组件级 CSS 变量；修正字号令牌引用
- Updated dependencies [df8bd87]
  - @veltra/styles@1.1.12
  - @veltra/directives@1.1.12
  - @veltra/utils@1.1.12
  - @veltra/compositions@1.1.12
  - @veltra/icons@1.1.12

## 1.1.11

### Patch Changes

- 3da8564: Collapse 新增 `bordered` 边框模式属性；Tabs 移除无内容时冗余渲染判断，简化内容渲染逻辑
  - @veltra/utils@1.1.11
  - @veltra/styles@1.1.11
  - @veltra/compositions@1.1.11
  - @veltra/directives@1.1.11
  - @veltra/icons@1.1.11

## 1.1.10

### Patch Changes

- 106d0d6: 重构 UButton 样式以支持全胶囊圆角与组件级 CSS 变量，重构 UCollapse 为独立胶囊卡片设计并废弃 bordered 属性和 Exposed 实例方法，同时简化 UTabs 动画为 fade 淡入淡出。
  - @veltra/utils@1.1.10
  - @veltra/styles@1.1.10
  - @veltra/compositions@1.1.10
  - @veltra/directives@1.1.10
  - @veltra/icons@1.1.10

## 1.1.9

### Patch Changes

- ca68f74: chore: republish all packages since 1.1.8 was not published
- Updated dependencies [ca68f74]
  - @veltra/utils@1.1.9
  - @veltra/styles@1.1.9
  - @veltra/compositions@1.1.9
  - @veltra/directives@1.1.9
  - @veltra/icons@1.1.9

## 1.1.8

### Patch Changes

- 7cfd23b: 修复文件预览器问题
  - @veltra/utils@1.1.8
  - @veltra/styles@1.1.8
  - @veltra/compositions@1.1.8
  - @veltra/directives@1.1.8
  - @veltra/icons@1.1.8

## 1.1.7

### Patch Changes

- cc1d822: 优化基础主题配置与组件样式细节，增加并优化按钮、树形控件、级联选择器、表达式编辑器芯片、分页器、标签等组件在亮色/暗色及 Shadcn 主题下的样式表现与 CSS 变量定制支持。
- Updated dependencies [cc1d822]
  - @veltra/styles@1.1.7
  - @veltra/directives@1.1.7
  - @veltra/utils@1.1.7
  - @veltra/compositions@1.1.7
  - @veltra/icons@1.1.7

## 1.1.6

### Patch Changes

- 5fa0397: feat(desktop): 新增 kbd 组件，优化 batch-edit 样式与逻辑
  - @veltra/utils@1.1.6
  - @veltra/styles@1.1.6
  - @veltra/compositions@1.1.6
  - @veltra/directives@1.1.6
  - @veltra/icons@1.1.6

## 1.1.5

### Patch Changes

- 14c03c0: fix(desktop): 重构 action、batch-edit 组件逻辑与样式，简化 table 固定列实现，更新 form-item 与 dialog/drawer 样式
- Updated dependencies [14c03c0]
  - @veltra/compositions@1.1.5
  - @veltra/styles@1.1.5
  - @veltra/directives@1.1.5
  - @veltra/utils@1.1.5
  - @veltra/icons@1.1.5

## 1.1.4

### Patch Changes

- 27aa057: fix(desktop): expression-editor and number-range-input width; group-input add button type; multi-select-option ripple refactor

  fix(directives/ripple): use dataset-based reference counting for safe multi-instance collaboration

- Updated dependencies [27aa057]
  - @veltra/directives@1.1.4
  - @veltra/utils@1.1.4
  - @veltra/styles@1.1.4
  - @veltra/compositions@1.1.4
  - @veltra/icons@1.1.4

## 1.1.3

### Patch Changes

- 将表单上下文抽到 `@veltra/utils`，统一 `form` 相关组件的 `provide/inject` 入口。
- Updated dependencies
  - @veltra/utils@1.1.3
  - @veltra/compositions@1.1.3
  - @veltra/directives@1.1.3
  - @veltra/styles@1.1.3
  - @veltra/icons@1.1.3

## 1.1.2

### Patch Changes

- ef0ef2d: Refine shared expand transitions and related component/theme behavior.
- Updated dependencies [ef0ef2d]
  - @veltra/utils@1.1.2
  - @veltra/styles@1.1.2
  - @veltra/compositions@1.1.2
  - @veltra/directives@1.1.2
  - @veltra/icons@1.1.2

## 1.1.1

### Patch Changes

- Updated dependencies [a9e4a86]
  - @veltra/styles@1.1.1
  - @veltra/directives@1.1.1
  - @veltra/utils@1.1.1
  - @veltra/compositions@1.1.1
  - @veltra/icons@1.1.1

## 1.1.0

### Minor Changes

- dad6fef: refactor: replace hardcoded backdrop-filter with bg-filter CSS variable across components; add `is-not` SCSS mixin for cleaner disabled state selectors; improve input clearable/suffix interaction; add number-input clearable support; fix badge type safety; fix palette clear alpha bug; fix select displayed value; fix progress-nodes border color token; adjust hero/shadcn/glass themes

### Patch Changes

- Updated dependencies [dad6fef]
  - @veltra/styles@1.1.0
  - @veltra/directives@1.1.0
  - @veltra/utils@1.1.0
  - @veltra/compositions@1.1.0
  - @veltra/icons@1.1.0

## 1.0.15

### Patch Changes

- d8b4829: fix: expression-editor IME 合成保护 & chip 样式调整 & tip 重定位优化
  - @veltra/utils@1.0.15
  - @veltra/styles@1.0.15
  - @veltra/compositions@1.0.15
  - @veltra/directives@1.0.15
  - @veltra/icons@1.0.15

## 1.0.14

### Patch Changes

- 3da006a: - desktop: 重写 expression-editor，移除 lexical 依赖；batch-edit 合并精简实现
  - desktop: action / cascade / code-editor / dialog / layout / number-input / table / tree 体验与样式细节优化
  - icons: 新增 dot 图标
  - styles: 调整 spring 动效曲线
  - compositions: 精简 use-drag 内部实现
- Updated dependencies [3da006a]
  - @veltra/icons@1.0.14
  - @veltra/styles@1.0.14
  - @veltra/compositions@1.0.14
  - @veltra/directives@1.0.14
  - @veltra/utils@1.0.14

## 1.0.13

### Patch Changes

- de2c2ce: 重构 Collapse 组件 props 类型：`CollapseProps` 改为继承 `ComponentProps` 复用通用 `size`，组件内部不再显式列出各个 prop，直接使用 `defineProps<CollapseProps>()`。
  - @veltra/utils@1.0.13
  - @veltra/styles@1.0.13
  - @veltra/compositions@1.0.13
  - @veltra/directives@1.0.13
  - @veltra/icons@1.0.13

## 1.0.12

### Patch Changes

- b072b20: Collapse 组件全面增强：新增 `size` / `bordered`(ghost) / `iconPosition` / `expandIcon` / `hideIcon`，以 `height` 数值过渡替代 `grid-template-rows` 提升嵌套场景流畅度，暴露 `toggle` / `expand` / `collapse` / `expandAll` / `collapseAll` 实例方法，`#icon` 插槽提供 `isActive` 状态；`@veltra/vite` resolver 注册 `UCollapse` / `UCollapseItem` 自动按需引入。
  - @veltra/utils@1.0.12
  - @veltra/styles@1.0.12
  - @veltra/compositions@1.0.12
  - @veltra/directives@1.0.12
  - @veltra/icons@1.0.12

## 1.0.11

### Patch Changes

- 0b04546: 优化文件预览组件,样式更美观,体验更好
- 8992a55: 优化 code-editor 组件, 使用 one-dark 主题
  - @veltra/utils@1.0.11
  - @veltra/styles@1.0.11
  - @veltra/compositions@1.0.11
  - @veltra/directives@1.0.11
  - @veltra/icons@1.0.11

## 1.0.10

### Patch Changes

- f1bce93: 优化 tabs 组件样式
- Updated dependencies [f1bce93]
  - @veltra/styles@1.0.10
  - @veltra/directives@1.0.10
  - @veltra/utils@1.0.10
  - @veltra/compositions@1.0.10
  - @veltra/icons@1.0.10

## 1.0.9

### Patch Changes

- 81dbe41: 重构 use-lock -> use-user-action, 更加符合直觉
- 组件优化
- Updated dependencies
- Updated dependencies [81dbe41]
- Updated dependencies
  - @veltra/compositions@1.0.9
  - @veltra/directives@1.0.9
  - @veltra/styles@1.0.9
  - @veltra/icons@1.0.9
  - @veltra/utils@1.0.9

## 1.0.8

### Patch Changes

- f758a81: 修复样式问题
- Updated dependencies [f758a81]
  - @veltra/compositions@1.0.8
  - @veltra/directives@1.0.8
  - @veltra/styles@1.0.8
  - @veltra/icons@1.0.8
  - @veltra/utils@1.0.8

## 1.0.7

### Patch Changes

- a91e7a8: 新增面包屑组件
- Updated dependencies [a91e7a8]
  - @veltra/compositions@1.0.7
  - @veltra/directives@1.0.7
  - @veltra/icons@1.0.7
  - @veltra/styles@1.0.7
  - @veltra/utils@1.0.7

## 1.0.6

### Patch Changes

- ab2d8e6: 新增一个 vite 包
- Updated dependencies [ab2d8e6]
  - @veltra/compositions@1.0.6
  - @veltra/directives@1.0.6
  - @veltra/icons@1.0.6
  - @veltra/styles@1.0.6
  - @veltra/utils@1.0.6

## 1.0.5

### Patch Changes

- Updated dependencies
  - @veltra/icons@1.0.5
  - @veltra/utils@1.0.5
  - @veltra/styles@1.0.5
  - @veltra/compositions@1.0.5
  - @veltra/directives@1.0.5

## 1.0.4

### Patch Changes

- Fix published subpath exports so npm consumers resolve wildcard entries to the correct built files.
- Updated dependencies
  - @veltra/directives@1.0.4
  - @veltra/utils@1.0.4
  - @veltra/compositions@1.0.4
  - @veltra/styles@1.0.4
  - @veltra/icons@1.0.4

## 1.0.3

### Patch Changes

- Fix published package manifests to strip `exports.development` conditions from npm tarballs during release.
- Updated dependencies
  - @veltra/utils@1.0.3
  - @veltra/styles@1.0.3
  - @veltra/compositions@1.0.3
  - @veltra/directives@1.0.3
  - @veltra/icons@1.0.3

## 1.0.2

### Patch Changes

- 修复发布流程，确保发布到 npm 的内部包依赖不会保留 `workspace:*`，而是展开为对应版本号。
- Updated dependencies
  - @veltra/utils@1.0.2
  - @veltra/styles@1.0.2
  - @veltra/compositions@1.0.2
  - @veltra/directives@1.0.2
  - @veltra/icons@1.0.2

## 1.0.1

### Patch Changes

- 将 playground、移动端占位与内部 CLI 标为 `private`，避免 `changeset publish` 误发布；发布 1.0.1。
  - @veltra/utils@1.0.1
  - @veltra/styles@1.0.1
  - @veltra/compositions@1.0.1
  - @veltra/directives@1.0.1
  - @veltra/icons@1.0.1
