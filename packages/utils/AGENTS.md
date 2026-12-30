# AGENTS.md — @veltra/utils

工具函数、共享类型包。是整个组件库的底层依赖，不含任何 Vue 组件。共享 SCSS 与主题 TS 在 `@veltra/styles`。

## 目录结构

```
src/
├── index.ts              # 聚合导出 dom + helper + reactive + shared + types
├── ai/                   # OpenAI 兼容请求层（chat/completions 与 Responses API：请求体构造、SSE 解析、requestAiText；shared.ts 为内部共享实现不导出）
├── dom/                  # class-name, expand-transition, highlight, position, style, z-index
├── form/                 # index.ts（getFieldValue / isFieldModified / validateField）
├── helper/               # make-bem, tween, frame, create-increase, create-toggle, overflow-nav, vue 等
├── reactive/proxy.ts     # 响应式代理
├── shared/               # 共享常量（FORM_EMPTY_CONTENT 等）
└── types/                # 组件公共类型、form-context 等
```

## 导出子路径

| 子路径                 | 用途                       |
| ---------------------- | -------------------------- |
| `@veltra/utils`        | 工具函数 + 共享 + 类型聚合 |
| `@veltra/utils/shared` | 共享常量                   |
| `@veltra/utils/types`  | 公共类型定义               |

## BEM + SCSS

样式文件使用 `@veltra/styles`（详见 `packages/styles/AGENTS.md`）：

```scss
@use 'pkg:@veltra/styles/mixins' as m;
@use 'pkg:@veltra/styles/functions' as fn;

@include m.b(component-name) {
  color: fn.use-var(text-color, main);
}
```

## 关键工具

| 模块              | 导出    | 用途         |
| ----------------- | ------- | ------------ |
| `helper/make-bem` | `bem()` | BEM 类名     |
| `helper/tween`    | `Tween` | 补间动画     |
| `helper/frame`    | `frame` | rAF 封装     |
| `dom/z-index`     | —       | z-index 管理 |
| `form`            | `getFieldValue()`、`isFieldModified()`、`validateField()` | 表单字段路径读取、变更判定、字段规则校验 |
| `ai`              | `requestAiText()`、`buildOpenAIBody()`、`parseOpenAISSEStream()`、`buildOpenAIResponsesBody()`、`parseOpenAIResponsesSSEStream()`、`requestOpenAIResponsesStream()`、`postOpenAI()` | OpenAI 兼容请求 + SSE 解析（chat/completions 与 Responses API） |

## 依赖

- **peer**：`@cat-kit/core`、`vue`
- **被依赖**：compositions、directives、styles、desktop、mobile、sheet、ai

## 验证

```bash
bun run lint
vp test -F @veltra/utils
vp pack -F @veltra/utils
```
