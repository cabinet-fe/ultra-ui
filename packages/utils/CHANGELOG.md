# @veltra/utils

## 2.6.2

No changes in this release.

## 2.6.1

No changes in this release.

## 2.6.0

No changes in this release.

## 2.5.0

No changes in this release.

## 2.4.0

No changes in this release.

## 2.3.0

### Minor Changes

- e8c794e: 新增 OpenAI Responses API 请求层：`buildOpenAIResponsesBody()`（instructions / input 项 / 扁平工具构造）、`parseOpenAIResponsesSSEStream()`（output_text、reasoning、function_call 与 usage 事件解析）、`requestOpenAIResponsesStream()`；`postOpenAI()` 公开导出且非 2xx 时返回原 Response（供调用方降级重试），SSE 泵取与 usage 解析抽为内部共享实现（`ai/shared.ts`，行为不变）。

## 2.2.0

### Minor Changes

- 58a1e35: 新增 `AiAttachment` 类型并扩展 `AiMessage.attachments` 支持非图片文本附件上下文；跳过空 `assistant` 占位并为中止轮次未完成的 `toolCalls` 补齐兜底结果；修复 `parseOpenAISSEStream` 在中止后仍刷新工具调用的问题。

## 2.1.0

No changes in this release.

## 2.0.1

No changes in this release.

## 2.0.0

2026-05-08 的历史发布，版本号已被该次发布占用；该版本内容对应仓库早期状态，与 2.0.x 当前内容不一致，请使用 2.0.1 及以上版本。

## 1.16.1

No changes in this release.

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

No changes in this release.

## 1.15.0

No changes in this release.

## 1.14.1

No changes in this release.

## 1.14.0

No changes in this release.

## 1.13.3

No changes in this release.

## 1.13.2

No changes in this release.

## 1.13.1

No changes in this release.

## 1.13.0

### Minor Changes

- c112768: feat(desktop): USelect / UMultiSelect / UTreeSelect / UMultiTreeSelect 新增 `labelTemplate` 属性，选项展示文案支持 `{fieldKey}` 占位符按行字段插值（沿用 `o(option).get` 链式取值，支持嵌套路径），模板引用的字段未命中时整体回退 `row[labelKey]`；下拉选项、选中回显、已选标签、树节点文本与 `update:text` 回发统一渲染模板结果，filterable 对原始 label 与模板渲染结果任一 includes 命中即匹配。@veltra/utils 新增 `renderLabelTemplate` 工具函数

## 1.12.1

No changes in this release.

## 1.12.0

No changes in this release.

## 1.11.0

### Minor Changes

- d32074a: 新增 OpenAI 兼容 AI 文本请求层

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

No changes in this release.

## 1.7.15

No changes in this release.

## 1.7.14

No changes in this release.

## 1.7.13

No changes in this release.

## 1.7.12

### Patch Changes

- 3c78557: - 表单（Form）：移除 `field:change`，仅保留 `field:update`（model 任意写入）。表单项仍向外 emit 自身的 `change`
  - 批量编辑（BatchEdit）：同步移除 `field:change`
  - 表单上下文：从 `provideFormContext` / `injectFormContext` 移除 `handleFieldChange`
  - 表单（Form）：插槽列表身份改为「调用方 `:key` → 组件名+field+出现次序」，不再用 `field` 或空的 vnode key。`v-if` 抽掉中间字段时相邻控件不再复用实例；同一 `field` 出现多次也能各自独立渲染。`showModified` 的「变更前」改为未挂载 vnode 副本，避免与编辑控件抢实例

## 1.7.11

No changes in this release.

## 1.7.10

### Patch Changes

- c4a10f4: - 表单上下文（`provideFormContext` / `injectFormContext`）：`handleFieldChange` 参数放宽为 `(field: string, ...args: any[])`，并新增 `handleFieldUpdate` 用于 `model` 字段更新回调

## 1.7.9

No changes in this release.

## 1.7.8

## 1.7.7

## 1.7.6

## 1.7.5

## 1.7.4

## 1.7.3

### Patch Changes

- 5548294: 适配 `@cat-kit/core` 1.2：用 `copy()` 替代已移除的 `o().copy()`，peer 最低版本提升至 1.2.1。

## 1.7.2

## 1.7.1

## 1.7.0

## 1.6.6

## 1.6.5

## 1.6.4

## 1.6.3

## 1.6.2

## 1.6.1

## 1.6.0

### Minor Changes

- 14cdce4: ExpandTransition 新增 `onEnd` 回调。

## 1.5.0

### Patch Changes

- 121918a: - `@veltra/sheet`：弹层型工具面板（填充/边框/字体色/字号/查找/导入/导出）改为 `UDropdown`
  锚点定位（Teleport 到 `#pop-container` + floating-ui）——面板左缘跟随触发按钮、自动翻转 /
  边界移位；工具栏滚动 / 窗口缩放时自动关闭（不再固定钉在工具栏右下角）
  - `@veltra/utils`：`getScrollParents` / `getNearestScrollParent` 将横向可滚动父级
    （`overflow-x` 容器）计入——弹层在横向滚动容器内能正确监听滚动并自动关闭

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

## 1.2.33

## 1.2.32

## 1.2.31

## 1.2.30

## 1.2.29

## 1.2.28

## 1.2.27

## 1.2.26

## 1.2.25

### Patch Changes

- e6a0721: UCodeEditor：`language` 改为 `langs` + `v-model:lang`，新增 prefix/suffix 外壳；表单组件统一用 `fieldKey` 处理 label/value 字段名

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

## 1.2.2

## 1.2.1

### Patch Changes

- acadad3: 将表单字段校验规则与通用属性类型上移至 `@veltra/utils.FormComponentProps`，删除 `@veltra/desktop` 中的 `form-field` 类型。

## 1.2.0

### Minor Changes

- a9b9eff: 重构表单体系：移除 `IFormModel` / `dynamic-form-model`，`UForm` 改为使用 `Record` 数据模型；校验逻辑下沉至 `form-item` 与各表单控件 `rules` 属性；从 `@veltra/utils` 移除 `validate` 导出及相关类型。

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

### Patch Changes

- 将表单上下文抽到 `@veltra/utils`，统一 `form` 相关组件的 `provide/inject` 入口。

## 1.1.2

### Patch Changes

- ef0ef2d: Refine shared expand transitions and related component/theme behavior.

## 1.1.1

## 1.1.0

## 1.0.15

## 1.0.14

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

## 1.0.4

### Patch Changes

- Fix published subpath exports so npm consumers resolve wildcard entries to the correct built files.

## 1.0.3

### Patch Changes

- Fix published package manifests to strip `exports.development` conditions from npm tarballs during release.

## 1.0.2

### Patch Changes

- 修复发布流程，确保发布到 npm 的内部包依赖不会保留 `workspace:*`，而是展开为对应版本号。

## 1.0.1
