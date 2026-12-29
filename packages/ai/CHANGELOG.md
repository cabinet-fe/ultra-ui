# @veltra/ai

## 3.1.0

### Minor Changes

- 08b4d9d: 新增侧边面板多标签切换与单标签关闭能力：
  
  - `UAiSidePanel` 新增 `tabs`、`v-model:active-tab`、`tabsClosable` props 与 `close-tab` 事件，并导出 `AiSidePanelTab` 类型；传入非空 `tabs` 时在面板头部渲染水平标签栏，全屏模式下切换标签保持全屏，默认插槽新增 `activeTab` 参数。
  - `useChatPanel` 新增 `toolIcons`、`toolIconMatcher` 选项与 `openPanelCalls`、`panelTabs`、`closeTab` 返回值，`UAiChat` 默认接入侧边面板多标签栏，支持切换、单个关闭标签以及通过工具卡片「查看面板」恢复已关闭标签。

### Patch Changes

- 08b4d9d: 修复通过 `call_tool` 调用延迟加载的面板工具时，侧边面板标题、图标与默认宽度未按目标工具定义解析的问题。

## 3.0.0

### Major Changes

- 70f26e3: 迁移至 `smooth-mark` 并重构 Markdown 渲染层：
  
  - `UAiChat`、`UAiMessageList`、`UAiBubble` 的 `rendererProps` 由 `Record<string, unknown>` 收紧为强类型 `AiMarkdownOptions`。
  - 移除 `markstream-vue` 依赖，内置增量流式 `AiMarkdown` 内核与代码块、表格（标准 GFM 复制）、列表、任务框、提示容器、图片、公式渲染组件，正文图片点击接入 `preview-image`。
  
  迁移方式：宿主若曾向 `rendererProps` 透传 `markstream-vue` 专有属性，改为通过 `rendererProps.renderer` 覆写对应节点。
- 70f26e3: 拆出 `@veltra/ai/chat` 纯无头入口并将消息模型改为有序 `parts`：
  
  - 新增 `@veltra/ai/chat` 纯无头入口，`useChat` 改为接收 `UseChatOptions`，与组件和样式零耦合；`UAiChat` 按需注入内置问答工具。
  - 消息模型改为有序 `parts`（`text` / `reasoning` / `tool` / `custom`），移除独立 `tool` 消息与 `contentOffset`，由 `toWireMessages` 展开多轮工具消息。
  - 统一 `ChatInteraction` 处理审批、提问与自定义交互，支持流式工具参数、相邻 parallel 工具并发及 `UAiChat` 底部停靠交互。
  - 移除 `UAiOrb` 公开入口与 `reply-flow`。
  
  迁移方式：无头对话逻辑改为从 `@veltra/ai/chat` 导入 `useChat` 并传入 `UseChatOptions`；消费消息内容时改为遍历 `message.parts`（按 `type` 区分 `text` / `reasoning` / `tool` / `custom`）。

### Patch Changes

- 70f26e3: 升级 `@cat-kit/core` 与 `@cat-kit/fe` peer 依赖范围至 `^1.3.0`。

## 2.8.5

### Patch Changes

- f037203: 变更桌面端、移动端、AI 与 Sheet 组件字号统一使用主题 `font-size-*` token，调整默认主题辅助字号 `font-size-assist` 档位为 `11px` / `12px` / `13px`，并使表单错误提示与 `UText` 预设随主题字号联动。
- f037203: 变更 `@veltra/ai` 运行时依赖 `markstream-vue` 版本下限至 `^2.0.39`。

## 2.8.4

### Patch Changes

- 21f9f88: `UAiMessageList` 的吉祥物从扁平表情球换成 3D 粒子球：48 颗主题色圆点铺在球面，正面的点大而实、背面与轮廓处的点小而淡，球心垫一层轻柔星云辉光撑出体积；球体轮廓固定，任何运动状态下都不会变扁 / 变窄。粒子颜色取主题主文字色，浅色 / 深色主题自然融入，不额外画球体边框。吉祥物尺寸 30px。
  
  - 状态：未工作（`idle`）慢速自转、平稳呼吸，粒子聚拢不扩散；思考中（`thinking`）粒子扩散拉开、快速运动，辉光铺开、呼吸加快；工具调用进行中粒子按笔画顺序拼成带辉光的点阵字母「U」；正文输出中（`speaking`）粒子聚回球体，按说话节奏脉冲、辉光同步闪动。
  - 瞬时反应：`happy` 绽放回弹并提亮，`shock` 炸开抖动，`frustrated` 抖动并变淡。
  - 点击：粒子快速散开再慢慢聚拢回原形态（约 1.8s），辉光同步提亮；聚拢途中再点从当前幅度接到峰值，不跳变。
  
  基于 Canvas 2D 轻量化实现：48 颗粒子基点与 U 字目标点启动时预计算，逐帧复用临时向量、零粒子对象分配；帧率上限 60，安静时（`idle`、已拼好 U 字形的工具调用阶段）降到 30。滚出视口与 `prefers-reduced-motion` 均会停帧或降级为静态帧。
- 21f9f88: `UAiQuestionCard` 的「跳过」改为放弃整组提问：点击后不再只跳过当前题并翻到下一题，而是不回答全部问题，立即提交。
  
  - 跳过时 `submit` 派发的 `answers` 每一项都是 `{ question, answer: '', skipped: true }`，此前已作答的内容不保留。
  - 「提交」仍要求全部题作答完成，不再有「部分题作答、部分题跳过」的结果。
  
  迁移：此前靠逐题点「跳过」拿到的混合结果没有了；`answers` 全部带 `skipped: true` 即表示用户放弃了整组提问。

## 2.8.3

### Patch Changes

- fc40534: 修复组件样式引用了主题未定义 token、弹出层字号失效与第三方 `color-mix` 前景色丢失的问题。
  
  - `UFormItem` / `UPaginator` 的字号改用 `--u-font-size-main-<size>`：此前引用的 `--u-form-component-font-size-*` 在主题里从未定义，且未带回退，实际取不到值。
  - `UDivider` 的垂直/带文字间距与 `UAnchor` 的字号补齐 size 参数：`fn.use-var(gap)`、`fn.use-var(font-size-main)` 会编译成 `var(--u-gap)` / `var(--u-font-size-main)`，而主题只输出带尺寸后缀的版本，这些 token 解析为空。
  - `UFormItem` 的 tips 字号改由 `UTip` 的 `size` 档承载：`UTip` 的内容 teleport 到 `#pop-container`，`__tips` 上的祖先尺寸选择器命中不到；`TipProps` 同步新增 `size`。
  - `UFormItem` 与 `UForm`（移动端）的卡片底色改用已定义的 `--u-bg-color-top`：`fn.use-var(bg-color)` 指向不存在的 `--u-bg-color`。
  - `UAiBubble` 为 markstream diff 折叠行补实色回退：库用 `color-mix(in lab, ...)` 派生文字色，Chrome 103 不支持该语法，整条声明失效导致该行文字色丢失。

## 2.8.2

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

## 2.8.1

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

## 2.8.0

### Minor Changes

- 5d195a4: - 新增 17 个独立可组合 AI 组件（从 `UAiChat` 拆出 `UAiApprovalBanner`、`UAiAttachments`、`UAiBubble`、`UAiComposer`、`UAiContextPicker`、`UAiContextUsage`、`UAiJobBar`、`UAiMessageList`、`UAiMessageQueue`、`UAiModelPicker`、`UAiQuestionCard`、`UAiReasoning`、`UAiReasoningPicker`、`UAiSessionNav`、`UAiSidePanel`、`UAiStepGroup`、`UAiToolCall`），支持独立导出与按需加载样式。
  - 新增按 `contentOffset` 排布回复流工具与 session 模式 `question/requested` 流内关联渲染，并导出 `createQuestionToolMeta`；优化轮次进行中操作区显隐与轮次结束后过程收拢。
  - 移除入口无引用的公开导出：`readFileAsAttachment`、`AskQuestionArgs`、`TurnStep`、`ToolCallStatus`、`ChatJobStatus`、`AiAttachmentsSize`、`ChatToolContext`、`UseChatOptions`、`OpenAITransportOptions`。

## 2.7.0

### Minor Changes

- 17dafa7: 修复 `renderTo: 'reply'` 工具面板被同消息正文压到其后的问题：面板挂入正文闭段前的当前段，渲染顺序变为「思考步骤行 → 提问面板 → 段末正文」，多轮追问时新一轮待答面板紧跟本轮思考、不再堆在上一轮已答摘要之后（内置 askQuestion 同步受益）。
- 2fc5869: 组件样式改为随组件模块自身按需加载：组件 SFC 的 script 首部 `import './style'`，宿主显式 `import { UButton } from '@veltra/desktop'` 即可获得对应样式（依赖组件样式一并带出），不再需要 `@veltra/vite` resolver 或手动 `import '@veltra/desktop/components/<name>/style'`。未用到的组件与样式保持同粒度 tree-shake。`@veltra/vite` 已废弃并在 npm 标记 deprecate；全量样式入口 `@veltra/<pkg>/style` 与 `install` 全局注册不受影响。

## 2.6.0

### Minor Changes

- e8c794e: `createOpenAITransport` 支持 OpenAI Responses API（`/v1/responses`）并优先使用：`ChatProvider.mode` 可显式指定 `'responses'` / `'chat'`，缺省 auto——endpoint 以 `/responses` / `/chat/completions` 结尾按后缀识别，裸 base URL 优先请求 `<base>/responses`、返回 404 / 405 时依次回退 `<base>/chat/completions` 与 endpoint 原地址（chat 格式），探测命中后记忆直连。responses 模式下 systemPrompt 写 `instructions`、消息历史转 `input` 项、工具为扁平结构、推理等级缺省写 `reasoning.effort`，`response.failed` / `error` 事件统一经 `onError` 上报。

## 2.5.0

### Minor Changes

- 58a1e35: 新增 `AiChat` 任意文件附件上传与本地文本提取（`accept` 缺省不再限制类型）、流式输出节流及 `AskQuestionOption` 导出；`ChatTool` 新增 `hideInSteps` 选项且 `panelWidth` 缺省平分容器宽度；新增 `@cat-kit/core >= 1.2.1` peer 依赖。

### Patch Changes

- 58a1e35: 修复 ai-chat 侧边面板缺少最小高度限制的问题：面板内容超出高度时不再撑大布局导致输入框被顶出可视区。

## 2.4.0

### Minor Changes

- d6ba097: `UAiChat` 内 markstream 渲染的代码块、行内代码、表格等派生变量映射 `--u-*` 主题 token：亮暗色随宿主主题自动翻转，暗色主题下代码块不再恒为白底。
- d6ba097: `UAiChat` 消息编排重构为步骤行：思考、工具调用等过程步骤压缩为固定高度步骤行，行内实时展示当前步骤，出现文字回答后闭合定格为「已完成 N 个步骤」，后续步骤另起一行；点击行可展开全部步骤列表（思考块 + 工具卡片），出现待确认或内联 UI 时自动展开。
- d6ba097: 工具 `renderTo` 新增 `'reply'` 档：自定义渲染卡片作为消息块常驻回复流（该段步骤行之后、段末文字回答之前），live 期间实时渲染进度与错误，落定后不再随步骤行折叠。适合天气卡片这类「UI 即答案」的常驻结果卡片。

### Patch Changes

- d6ba097: `UAiChat` 用量环 hover 高亮改为圆角方形淡色底，不再加深环底轨，占比读数在 hover 下保持原色。
- Updated dependencies [d6ba097]
- Updated dependencies [bf4bcdd]
  - @veltra/desktop@2.0.0
  - @veltra/styles@2.0.0
  - @veltra/compositions@2.0.0
  - @veltra/utils@2.0.0

## 2.3.2

### Patch Changes

- d641043: 放缓入场缓动曲线，恢复 150ms 级微交互的可感知过程。
  
  - 主题 `transition.easeOut` 由 `cubic-bezier(0.23, 1, 0.32, 1)` 改为 `cubic-bezier(0.33, 1, 0.68, 1)`。原曲线在 15ms 就走完 40%、75ms 走完 97%，150ms 级的过渡几乎是一帧闪出；新曲线前段仍快，但整个过程可见。
  - `fade-scale`、`slide-down` / `slide-up`、`zoom-in` 系列、`UTag`、`UMTag`、`UTip`、AI 对话面板与 `UDialog` 最大化翻转里写死的同一条曲线同步替换，避免主题 token 与局部硬编码分叉。
  - `UScroll` 滚动条出现/隐藏时长由 `fast`（0.15s）改为 `normal`（0.25s）；悬停变宽保持 `fast`，但曲线随主题更新，不再瞬移。

## 2.3.1

### Patch Changes

- ab74627: 更新 `markstream-vue` 依赖至 `^2.0.20`。

## 2.3.0

### Minor Changes

- 1e13ae3: 变更进出场动效，高频控件不再从零放大，共享过渡去掉过冲。
  
  - 复选框、单选框、输入框、多行文本和各类选择器的勾选或弹出不再使用 `zoom-in`。
  - `UTag` 出现时从 `scale(0.96)` 淡入，不再从 0 放大。
  - `fade-scale` 进入从 `scale 0.96`、离开到 `scale 0.98`，时长 200ms / 160ms，曲线改为 `cubic-bezier(0.23, 1, 0.32, 1)`。`slide-down` / `slide-up` 与 `zoom-in` 系列使用同一条曲线。主题 `easeOut` 同步为这条曲线。
  - `UDialog` 最大化改为 transform，不再动画宽高。`UDrawer` 离开使用同一条 ease-out。
  - `USegment` 选中滑块跟随选项滑动。`UTabs` 指示条跟随当前标签，标签内容不再交叉淡入淡出。
  - 导航子菜单展开可被中途打断。滚动条只动画 `transform` 与 `opacity`。表单错误提示不再回弹。`UTip` 从触发点缩放出现。
  - `prefers-reduced-motion: reduce` 时，`fade-scale`、`slide`、`zoom-in`、消息、通知和 AI 对话只保留透明度。

## 2.2.5

### Patch Changes

- 7d8ddb0: 修复 `UAiChat` 在输入法组合态按回车确认候选词时误发送消息，现在组合态回车只上屏不发送。

## 2.2.4

### Patch Changes

- 9f80298: chore(deps): @veltra/ai 升级 markstream-vue ^2.0.19；@veltra/desktop 升级 infinitable ^0.1.8

## 2.2.3

### Patch Changes

- d32074a: openai transport 复用 @veltra/utils 通用请求层，消除重复实现

## 2.2.2

### Patch Changes

- 30fbd90: - ai: 会话模式断线重连不再让消息在「完成 / 思考中」间来回翻转——`ChatSessionEvent` 新增 `history` 标记（历史回放/断线补拉来源），fold 对流式中的消息不降级为 done、不用更短的落后快照覆盖内容，内容取更长者；`seq` 类型改为可选以匹配瞬态/历史事件的真实形态
  - ai: session 模式 `onDisconnect` 不再把 `running` 置 false（断线 ≠ 停止，由重连回放的 prompted/idle 收敛），修复步骤间隙断线导致过程块在「已完成 / 思考中」折叠态反复横跳、消息数量跳变

## 2.2.1

### Patch Changes

- c23b2c0: - 新增 UKanban 看板组件：列内卡片拖拽排序与跨列转移，v-model:columns 写回，支持 card / header / empty 插槽
  - URichTextEditor 支持图片：工具栏插入、粘贴与拖拽导入，新增 uploadImages 方法供外部上传后回写地址
  - 修复 UFormItem 错误态未压制表达式/代码/富文本编辑器描边的问题
  - 修复条件/表达式编辑器 disabled、readonly 归一成 false 后挡住 UForm 透传的问题
  - 修复表达式编辑器 IME 合成期间占位符不消失的问题
  - UAiChat 过程块改为本轮落定后才折叠，流式输出期间可继续回看工具调用

## 2.2.0

### Minor Changes

- 8d5beb4: 模型选择与推理等级交互重构（对齐 Claude.ai / ChatGPT / Cherry Studio 等的主流形态）：
  
  - 推理等级从模型列表的行内手风琴拆为输入栏右簇的**独立选择器**：当前模型可选等级 ≥2 档时显示，点开为小面板单选；模型列表回归纯扁平列表
  - 模型与推理面板均改为向上弹出（新增的 `UDropdown` `direction` / `alignment` 能力），输入框贴屏幕底部时选项不再溢出视口
  - 模型面板列表超高时内部滚动（上限 280px），模型较多时不再撑破屏幕
  - 移除行内手风琴后，"展开动画期间量高失真导致面板定位漂移"的问题随代码一并消除

## 2.1.11

### Patch Changes

- 6819aa4: UAiChat：输入栏 token 用量改为环形进度展示（悬浮展开明细面板），支持根据模型的 `contextWindow` 计算上下文占用比；生成中在工作指示旁实时跳动计时，收尾停留及历史答案操作区展示本轮耗时；优化消息列表限宽结构，使滚动条挂载于会话主列右侧。

## 2.1.10

### Patch Changes

- 6d87d57: UAiChat：工具卡片与思考过程默认折叠（思考中折叠头部右侧滚动展示最新一行思考）；待确认、有内联 render/插槽的进行中调用与 terminal 答复工具仍自动展开；`autoCollapse` 缺省规则改为一律 `true`（terminal 终结工具缺省 `false`）。消息列表滚动条不再常驻；上翻时的回底入口移至列表下方并改为纯向下箭头按钮。`UAiOrb` 不再作为公共组件导出（无外部使用方，按 patch 处理）。

## 2.1.9

### Patch Changes

- d3ca2e1: fix(ai): UAiChat 消息列表容器补充纵向内边距，首条消息与滚动内容不再贴边

## 2.1.8

### Patch Changes

- 9f3c29a: - 升级 markstream-vue 依赖至 ^2.0.8

## 2.1.7

### Patch Changes

- 3501e45: 修复 Select 等组件样式变量绑定错误与非标 Token：
  - Select / AutoComplete / Contextmenu 修复选项误绑 `--u-nav-*` 侧栏变量的问题，补充对应组件级外观 token 并适配明暗对比度
  - 纠正 Card / DualNav / Breadcrumb / ProgressNodes / ConditionEditor / ExpressionEditor / RichTextEditor 等多处非标与缺失 token 引用
  - 统一修正 `text-color, secondary` 为规范 token `text-color, second`

## 2.1.6

### Patch Changes

- 33022a9: fix(ai): 优化 UAiChat 输入框高度自适应与 placeholder 文本截断样式

## 2.1.5

### Patch Changes

- 23057b4: fix(ai): 优化 UAiChat 输入框内边距样式

## 2.1.4

### Patch Changes

- 75eca4f: - `@veltra/ai`：支持 Token 用量统计展示与清空会话功能。
    - `UAiChat` 与 `useChat` 增加 `tokenUsage`（累计）和 `lastTurnUsage`（单轮）用量跟踪，支持在输入栏展示用量与明细；
    - `UAiChat` 输入栏新增清空会话二次确认按钮，并优化清空后即时恢复空闲欢迎状态的交互。

## 2.1.3

### Patch Changes

- c951706: - `@veltra/sheet-core`：优化表格网格与浮动图性能。改用 `customComputeRowHeight` 按需获取行高并预置列宽，避免全量行高数组遍历与反复重绘；优化单元格遍历与图片图层 DOM / ObjectURL 管理。
  - `@veltra/sheet`：优化 sheet 切换激活逻辑，避免切 tab 时全量重放列宽与重复同步模型。
  - `@veltra/ai`：优化 AI 对话样式。加固 Markstream 变量作用域与小屏列表边距，调整折叠工具项与输入框层级阴影样式。

## 2.1.2

### Patch Changes

- dec95c9: 修复思考过程与「生成出错 / 已停止生成」状态文字在默认主题下对比度过低的问题（`assist` → `second`）。
  
  新增轮次级「已完成」折叠块：一轮对话中最终答案开始输出（或该轮结束）后，之前的思考与工具调用过程自动收起并卸载过程 DOM，点击可展开逐层钻取；regenerate 重跑时过程自动复位为实时可见。载入历史会话时思考块默认折叠。
- dec95c9: 空闲欢迎区钉在输入框上方（滚动容器外），工作中活体球立即跳到列表末尾、结束后跳回；thinking 状态在球体右上角显示同色「?」。

## 2.1.1

### Patch Changes

- 9244226: 修复受控 `v-model:messages` 下流式 assistant 回复被父级快照回显冲掉的问题。

## 2.1.0

### Minor Changes

- 14cdce4: UAiChat 优化消息流式吸底体验，支持复制与重新生成消息，思考过程与工具卡片折叠卸载 DOM 降低长对话渲染开销。
- b1d6b24: UAiChat 工具渲染新增 `renderTo: 'panel'`：工具的 `render` 组件可展示在对话区右侧的侧边面板中（新调用自动打开聚焦，工具卡片仅留「查看面板」入口可切回历史调用），适合后台页面、表单、图表、列表等大交互区工具；`ChatTool.panelWidth` 可指定该工具面板的默认宽度（缺省 420px）。面板与会话区布局基于 `ULayout` 分列，宽度支持拖拽调节。

  `ULayout` 新增 `colMinSizes` 属性（按列约束 resizable 拖拽的最小宽度）与 `resize-start` / `resize-end` 事件；程序化变更 `cols` 时拖拽手柄位置同步更新。

### Patch Changes

- b1d6b24: UAiChat 欢迎区活体球缩小、工作指示球放大；对话结束或失败时工作球停留约 2.5 秒再隐藏（成功播 happy，出错播 frustrated）。
- b1d6b24: UAiChat 输入区发送与停止按钮互斥：会话进行中输入为空时显示停止，有内容时显示发送（加入待发送队列）。
- 065f5c5: 优化模型选择器的推理等级交互：移除突兀弹出的右侧思考强度子面板，改为在模型行下方行内手风琴平滑展开；已选中模型的等级胶囊展示当前推理等级而非默认等级。

## 2.0.0

### Major Changes

- 1a8d118: 提问工具改为 UAiChat 始终内置自动注入；移除公开导出 `createAskQuestionTool`（保留 `AskQuestion*` 类型）。用户无需再手动创建并传入该工具，同名用户工具将被忽略。

### Minor Changes

- 1a8d118: `createOpenAITransport` 改为多 Provider 配置（按模型路由；支持完整 URL / 相对路径）；UAiChat 输入栏增加模型与推理等级选择器（`models` / `v-model:model` / `v-model:reasoning-level`）。旧的单字段 `{ endpoint, apiKey, model }` 选项已移除。

## 1.4.0

### Minor Changes

- 600b6a8: `ChatTool` 支持 UI 元信息：`icon`（自定义工具图标）、`label`（显示名）、`render`（自定义卡片内容渲染，组件或渲染函数，props 为 `{ toolCall }`，优先于 `tool-<name>` 插槽）与 `autoCollapse`（完成后是否自动折叠；缺省：有 `render` 时为 `false`，否则为 `true`）。注意：`tool-<name>` 插槽现在替换卡片整个 body（原先仅替换结果区）。新增内置提问工具 `createAskQuestionTool()`：模型可在需求不明确时发起提问，用户在工具卡片的内联分页表单中逐题作答（预设选项 + 自定义输入，「上一个 / 下一个」导航，末题显示「提交」），提交后回答回灌模型并展示问答摘要。
- 285e795: 新增 `@veltra/ai` 包：`UAiChat` AI 对话组件。以工具定义为核心，传入不同 `tools` 即可赋予助手不同能力；组件自动编排工具调用循环（tool_calls → 执行 → 结果回灌），支持 `needsConfirm` 内联确认、停止/重新生成、思考过程折叠展示与图片附件。渲染基于 `markstream-vue` 流式 markdown；通信层为可插拔 `ChatTransport` 适配器，内置零依赖的 `createOpenAITransport()`（OpenAI 兼容 SSE），也可自定义接入任意后端。同步导出与 UI 解耦的 `useChat()` 对话编排状态机，可用于无头（headless）场景。

### Patch Changes

- 394ea96: UCollapse 视觉改为边框卡片风格（对齐 AI tool-call），默认展开图标改为 ArrowDown 并旋转 180°；移除 collapse 专用 mix/theme token。`UCollapseItem` 支持独立 `v-model`；`UAiChat` tool-call 卡片直接复用独立 `UCollapseItem`，去掉重复的卡片壳与 chevron 样式。
- Updated dependencies [394ea96]
  - @veltra/desktop@1.4.0
  - @veltra/styles@1.4.0
  - @veltra/utils@1.4.0
  - @veltra/compositions@1.4.0
  - @veltra/icons@1.4.0
