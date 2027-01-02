---
title: UAiComposer AI 输入与控件组合件
description: '@veltra/ai 独立导出的 6 个输入与控制组件：全插槽化输入卡 UAiComposer（支持拖拽上传、剪贴板粘贴与回车策略）、纯拾取器 UAiContextPicker、Token 用量环 UAiContextUsage、一体化模型与推理滑块选择器 UAiModelPicker、独立胶囊滑块推理选择器 UAiReasoningPicker 与附件列表 UAiAttachments。'
aliases:
  [
    AiComposer,
    AiContextPicker,
    AiContextUsage,
    AiModelPicker,
    AiReasoningPicker,
    AiAttachments,
    AI 输入框
  ]
keywords:
  [
    UAiContextPicker,
    UAiContextUsage,
    UAiModelPicker,
    UAiReasoningPicker,
    UAiAttachments,
    AiComposerExposed,
    AiContextPickerItem,
    pick-files,
    attachment-error,
    droppable,
    enterBehavior,
    toolbar-left,
    toolbar-right,
    contextWindow,
    reasoningLevels,
    allowPasteImage,
    附件上传,
    模型选择,
    流光粒子,
    用量环
  ]
---

# UAiComposer AI 输入与控件组合件

`@veltra/ai` 导出 6 个可脱离 `UAiChat` 独立使用的输入与控制组件：`UAiComposer`、`UAiContextPicker`、`UAiContextUsage`、`UAiModelPicker`、`UAiReasoningPicker`、`UAiAttachments`。`UAiComposer` 默认提供自适应文本域、拖拽文件上传、剪贴板粘贴图片/文件、附件预览与发送/停止按钮；`UAiContextPicker` 为纯拾取组件，仅派发原始 `pick-files(File[])` 与 `select(item)`，本地文件读取与超限报错统一由 `UAiComposer.addFiles` 与 `attachment-error` 处理。

## 快速上手

前置：应用入口已执行 `import '@veltra/styles/normalize'` 并调用 `@veltra/styles/theme` 的 `loadTheme()`；显式导入组件时样式随组件自动按需加载。

```vue
<script setup lang="ts">
import {
  UAiComposer,
  UAiContextPicker,
  UAiModelPicker,
  type ChatAttachment,
  type ChatModel
} from '@veltra/ai'
import { ref } from 'vue'

const models: ChatModel[] = [
  {
    id: 'deepseek-flash',
    label: 'DeepSeek Flash',
    reasoningLevels: [
      { value: 'high', label: '高' },
      { value: 'max', label: '极致' }
    ]
  }
]

const text = ref('')
const model = ref('deepseek-flash')
const reasoningLevel = ref('high')

const onSend = (content: string, attachments: ChatAttachment[]) => {
  console.log('发送：', content, '附件数：', attachments.length)
}

const onAttachmentError = (error: Error, file: File) => {
  console.error(file.name, error.message)
}
</script>

<template>
  <UAiComposer v-model="text" @send="onSend" @attachment-error="onAttachmentError">
    <template #toolbar-left="{ addFiles, disabled }">
      <!-- UAiContextPicker 只派发原始 File[]，直接交给 UAiComposer.addFiles 读取与校验 -->
      <UAiContextPicker :disabled="disabled" @pick-files="addFiles" />
    </template>
    <template #toolbar-right="{ disabled }">
      <UAiModelPicker
        v-model="model"
        v-model:reasoning-level="reasoningLevel"
        :models="models"
        :disabled="disabled"
      />
    </template>
  </UAiComposer>
</template>
```

## API 签名

```ts
import type {
  AiPopoverAlignment,
  AiPopoverDirection,
  ChatAttachment,
  ChatModel,
  ChatReasoningLevel,
  ChatTokenUsage
} from '@veltra/ai'
import type { Component } from 'vue'

export interface AiComposerProps {
  /** 输入框文本，支持 v-model */
  modelValue?: string
  /** 待发送附件列表，支持 v-model:attachments */
  attachments?: ChatAttachment[]
  /** 是否处于生成中（空输入显示停止按钮，有内容显示发送入队），默认 false */
  running?: boolean
  /** 空闲态占位文案，缺省取 locale.inputPlaceholder（'输入消息...'） */
  placeholder?: string
  /** 生成中占位文案，默认 '会话进行中，发送的消息将进入待发送队列' */
  runningPlaceholder?: string
  /** 是否禁用输入与操作，默认 false */
  disabled?: boolean
  /** 单个附件最大字节数，内部默认 10485760（10MB） */
  maxAttachmentSize?: number
  /** 自定义本地文件转附件解析器（返回 ChatAttachment 接管该文件，返回空值回退默认逻辑） */
  resolveAttachment?: ChatAttachmentResolver
  /** 是否允许从剪贴板粘贴图片，默认 true */
  allowPasteImage?: boolean
  /** 是否支持拖拽文件上传，默认 true */
  droppable?: boolean
  /** 回车发送行为：'enter' 回车发送 / 'mod-enter' 需 Ctrl/Cmd+Enter 发送，默认 'enter' */
  enterBehavior?: 'enter' | 'mod-enter'
  /** 输入框自适应最大高度（px），默认 160 */
  maxHeight?: number
}

export interface AiComposerEmits {
  (e: 'update:modelValue', value: string): void
  (e: 'update:attachments', attachments: ChatAttachment[]): void
  (e: 'send', content: string, attachments: ChatAttachment[]): void
  (e: 'abort'): void
  (e: 'preview-image', src: string, alt?: string): void
  /** 附件超限或读取失败时触发 */
  (e: 'attachment-error', error: Error, file: File): void
}

export interface AiComposerExposed {
  setContent: (content: string) => void
  getContent: () => string
  focus: () => void
  addAttachments: (items: ChatAttachment[]) => void
  addFiles: (files: File[]) => Promise<void>
}

export interface AiContextPickerItem {
  key: string
  label: string
  icon?: Component
  description?: string
  disabled?: boolean
}

export interface AiContextPickerProps {
  items?: AiContextPickerItem[]
  /** 是否显示本地文件上传入口，默认 true */
  upload?: boolean
  /** 上传入口文案，缺省取 locale.uploadAttachment（'上传附件'） */
  uploadLabel?: string
  accept?: string
  /** 是否允许选择多个文件，默认 true */
  multiple?: boolean
  /** 弹出方向，默认 'top' */
  direction?: AiPopoverDirection
  /** 对齐方式，默认 'start' */
  alignment?: AiPopoverAlignment
  disabled?: boolean
}

export interface AiContextPickerEmits {
  /** 选择本地文件后立即关闭面板并透传原始 File 列表 */
  (e: 'pick-files', files: File[]): void
  (e: 'select', item: AiContextPickerItem): void
}

export interface AiContextPickerExposed {
  close: () => void
}

export interface AiContextUsageProps {
  /** 会话累计 token；为 null/undefined 时不渲染 */
  usage?: ChatTokenUsage | null
  lastRequestUsage?: ChatTokenUsage | null
  contextWindow?: number
  /** 是否展示缓存命中 / 未命中 / 写入明细，默认 false */
  detail?: boolean
  /** 弹出方向，默认 'top' */
  direction?: AiPopoverDirection
  /** 对齐方式，默认 'end' */
  alignment?: AiPopoverAlignment
}

export interface AiModelPickerProps {
  models: ChatModel[]
  modelValue?: string
  /** 当前选中的推理等级，支持 v-model:reasoning-level；无值时按当前模型 defaultReasoningLevel 回落 */
  reasoningLevel?: string
  /** 默认 '模型' */
  placeholder?: string
  /** 默认 'top' */
  direction?: AiPopoverDirection
  /** 默认 'end' */
  alignment?: AiPopoverAlignment
  disabled?: boolean
}

export interface AiModelPickerEmits {
  (e: 'update:modelValue', value: string): void
  (e: 'change', value: string, model: ChatModel): void
  (e: 'update:reasoningLevel', value: string | undefined): void
  (e: 'reasoningChange', value: string, level: ChatReasoningLevel): void
}

export interface AiReasoningPickerProps {
  /** 可选推理等级列表；仅 length > 1 时渲染 */
  levels: ChatReasoningLevel[]
  modelValue?: string
  /** 默认 '推理' */
  placeholder?: string
  /** 默认 'top' */
  direction?: AiPopoverDirection
  /** 默认 'end' */
  alignment?: AiPopoverAlignment
  disabled?: boolean
}

export interface AiReasoningPickerEmits {
  (e: 'update:modelValue', value: string): void
  (e: 'change', value: string, level: ChatReasoningLevel): void
}

export interface AiAttachmentsProps {
  /** 附件列表；空数组时不渲染 */
  items: ChatAttachment[]
  /** 默认 false */
  removable?: boolean
  /** 默认 'default' */
  size?: 'compact' | 'default'
}

export interface AiAttachmentsEmits {
  (e: 'remove', index: number, item: ChatAttachment): void
  (e: 'preview', item: ChatAttachment, index: number): void
}
```

## 参数说明

### UAiComposer

| 参数                 | 类型                     | 默认                                       | 必填 | 约束                                                                                                                 |
| -------------------- | ------------------------ | ------------------------------------------ | :--: | -------------------------------------------------------------------------------------------------------------------- |
| `modelValue`         | `string`                 | `''`                                       |  否  | `v-model` 双向绑定                                                                                                   |
| `attachments`        | `ChatAttachment[]`       | `[]`                                       |  否  | `v-model:attachments`，变更时产出新数组引用                                                                          |
| `running`            | `boolean`                | `false`                                    |  否  | `true` 且文本与附件皆为空时显示停止按钮，否则显示发送（入队）                                                        |
| `placeholder`        | `string`                 | `'输入消息...'`                            |  否  | `running: false` 时生效，缺省取 `locale.inputPlaceholder`                                                            |
| `runningPlaceholder` | `string`                 | `'会话进行中，发送的消息将进入待发送队列'` |  否  | `running: true` 时生效                                                                                               |
| `disabled`           | `boolean`                | `false`                                    |  否  | `true` 时禁止输入、拖拽、粘贴、删附件与提交                                                                          |
| `maxAttachmentSize`  | `number`                 | `10485760`                                 |  否  | 单文件字节上限（10MB）；超限文件经 `attachment-error` 事件上报                                                       |
| `resolveAttachment`  | `ChatAttachmentResolver` | `undefined`                                |  否  | 自定义本地文件转附件解析器（返回 `ChatAttachment` 接管该文件，返回空值回退默认逻辑；异常经 `attachment-error` 上报） |
| `allowPasteImage`    | `boolean`                | `true`                                     |  否  | 为 `false` 时忽略剪贴板中的位图图片文件（非图片文件不受影响）                                                        |
| `droppable`          | `boolean`                | `true`                                     |  否  | 为 `true` 时支持文件拖入并显示拖放提示蒙层                                                                           |
| `enterBehavior`      | `'enter' \| 'mod-enter'` | `'enter'`                                  |  否  | `'enter'` 单按回车发送（Shift+Enter 换行）；`'mod-enter'` 需 Ctrl/Cmd+Enter 发送；均规避 IME 组合态                  |
| `maxHeight`          | `number`                 | `160`                                      |  否  | 文本域自适应像素上限，超出转为纵向滚动                                                                               |

### 其余 5 个输入与控制组件

| 组件                 | 参数                                                       | 类型                                                      |                       默认                        |     必填      | 约束                                                                                                                                                                                                              |
| -------------------- | ---------------------------------------------------------- | --------------------------------------------------------- | :-----------------------------------------------: | :-----------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `UAiContextPicker`   | `items`                                                    | `AiContextPickerItem[]`                                   |                       `[]`                        |      否       | `key` 唯一，`disabled: true` 项不可选中；支持键盘上下/Home/End/Enter/Escape 导航                                                                                                                                  |
| `UAiContextPicker`   | `upload` / `uploadLabel`                                   | `boolean` / `string`                                      |               `true` / `'上传附件'`               |      否       | `upload: false` 隐藏文件上传入口；`uploadLabel` 缺省取 `locale.uploadAttachment`                                                                                                                                  |
| `UAiContextPicker`   | `accept` / `multiple`                                      | `string` / `boolean`                                      |               `undefined` / `true`                |      否       | 透传 `UFilePicker`；仅派发原始 `File[]`，不负责文件读取                                                                                                                                                           |
| `UAiContextUsage`    | `usage` / `lastRequestUsage` / `contextWindow` / `detail`  | 见签名                                                    | `undefined` / `undefined` / `undefined` / `false` |      否       | `usage` 为空不渲染；`lastRequestUsage` 与 `contextWindow > 0` 同时存在时绘制进度环占比                                                                                                                            |
| `UAiModelPicker`     | `models` / `modelValue` / `reasoningLevel` / `placeholder` | `ChatModel[]` / `string` / `string` / `string`            |     — / `undefined` / `undefined` / `'模型'`      | `models` 必填 | `models` 为空不渲染；当前模型 `reasoningLevels.length > 1` 时面板默认展示「模型名 > · 当前档位」与 `USlider`，点击模型名弹出独立模型列表气泡（`Escape` 仅关闭内层列表，选中多档模型后保持外层滑块卡片并更新段数） |
| `UAiReasoningPicker` | `levels` / `modelValue` / `placeholder`                    | `ChatReasoningLevel[]` / `string` / `string`              |            — / `undefined` / `'推理'`             | `levels` 必填 | 仅 `levels.length > 1` 时渲染；面板使用 `USlider` 胶囊滑块，支持关闭档位（`value` 为 `''` / `'off'` / `'none'`）                                                                                                  |
| 通用浮层属性         | `direction` / `alignment` / `disabled`                     | 见签名                                                    |                      见签名                       |      否       | `UAiContextUsage` 无 `disabled`；面板经 `UDropdown` Teleport 挂载                                                                                                                                                 |
| `UAiAttachments`     | `items` / `removable` / `size`                             | `ChatAttachment[]` / `boolean` / `'compact' \| 'default'` |             — / `false` / `'default'`             | `items` 必填  | 空数组不渲染；位图（不含 SVG）渲染缩略图，非位图显示扩展名徽标与大小                                                                                                                                              |

### 推理档位与滑轨背景

`UAiChat` 默认使用 `UAiModelPicker`，按当前模型的 `reasoningLevels` 顺序展示档位。独立的 `UAiReasoningPicker` 使用 `levels` 的顺序。两者的首档滑轨默认使用中性底色。仅当面板展开且选中末档时，滑轨背景显示流光粒子。末档为关闭档（`value` 为 `''`、`'off'` 或 `'none'`）时不显示粒子。系统开启减少动态效果（`prefers-reduced-motion: reduce`）时，粒子保持静止。

## 方法与事件

- **`UAiComposer`**
  - 事件：`update:modelValue`、`update:attachments`、`send(content, attachments)`、`abort()`、`preview-image(src, alt?)`、`attachment-error(error, file)`。
  - Exposed（`useTemplateRef<AiComposerExposed>`）：`setContent(content)`、`getContent()`、`focus()`、`addAttachments(items)`、`addFiles(files)`（异步 `Promise<void>`，按 `maxAttachmentSize` 校验并读取：位图转 base64 `dataUrl`，非位图含 SVG 切片读取前 512KB 提取 UTF-8 `textContent`）。
  - 插槽：`#header`、`#attachments="{ attachments, remove, preview }"`、`#toolbar`、`#toolbar-left="{ addAttachments, addFiles, disabled }"`、`#toolbar-right="{ disabled }"`、`#action="{ running, disabled, hasContent, showStop, send, abort }"`。
- **`UAiContextPicker`**
  - 事件：`pick-files(files: File[])`（关闭面板并同步透传原始文件列表）、`select(item: AiContextPickerItem)`（选中自定义项并关闭面板）。
  - Exposed：`close()`。
  - 插槽：`#trigger`、`#prepend="{ close }"`、默认插槽 `default="{ close }"`。
- **`UAiContextUsage` / `UAiModelPicker` / `UAiReasoningPicker` / `UAiAttachments`**
  - `UAiContextUsage` 默认插槽：`default="{ usage, lastRequestUsage, contextWindow, contextPercent, contextText, rows }"`。
  - `UAiModelPicker` 事件：`update:modelValue(value)`、`change(value, model)`、`update:reasoningLevel(value)`、`reasoningChange(value, level)`。
  - `UAiReasoningPicker` 事件：`update:modelValue(value)`、`change(value, level)`。
  - `UAiAttachments` 事件：`remove(index, item)`、`preview(item, index)`；插槽 `#item="{ item, index, isImage, remove, preview }"`。

## 典型示例

### 自定义上下文选项、拖拽上传与错误反馈

```vue
<script setup lang="ts">
import {
  UAiComposer,
  UAiContextPicker,
  type AiComposerExposed,
  type AiContextPickerItem,
  type ChatAttachment
} from '@veltra/ai'
import { UImagePreviewer } from '@veltra/desktop'
import { Document, Folder } from '@veltra/icons/normal'
import { ref, useTemplateRef } from 'vue'

const composerRef = useTemplateRef<AiComposerExposed>('composerRef')
const previewOpen = ref(false)
const previewSrc = ref('')
const errorTip = ref('')

const contextItems: AiContextPickerItem[] = [
  { key: 'schema', label: '接口契约', description: '附加 OpenAPI JSON 文本', icon: Document },
  { key: 'repo', label: '仓库目录', description: '附加工作区文件结构', icon: Folder }
]

const handleContextSelect = (item: AiContextPickerItem) => {
  const textContent = `上下文标识: ${item.key}`
  composerRef.value?.addAttachments([
    {
      name: `${item.key}.txt`,
      mimeType: 'text/plain',
      size: new Blob([textContent]).size,
      dataUrl: '',
      textContent
    }
  ])
  composerRef.value?.focus()
}

const handleSend = (content: string, attachments: ChatAttachment[]) => {
  errorTip.value = ''
  console.log('发送内容与附件：', content, attachments.length)
}

const handleAttachmentError = (err: Error, file: File) => {
  errorTip.value = `${file.name}：${err.message}`
}

const handlePreviewImage = (src: string) => {
  if (!src) return
  previewSrc.value = src
  previewOpen.value = true
}
</script>

<template>
  <UAiComposer
    ref="composerRef"
    enter-behavior="mod-enter"
    :max-attachment-size="2 * 1024 * 1024"
    @send="handleSend"
    @preview-image="handlePreviewImage"
    @attachment-error="handleAttachmentError"
  >
    <template #header>
      <div v-if="errorTip" role="alert">{{ errorTip }}</div>
    </template>
    <template #toolbar-left="{ addFiles, disabled }">
      <UAiContextPicker
        :items="contextItems"
        :disabled="disabled"
        @pick-files="addFiles"
        @select="handleContextSelect"
      />
    </template>
  </UAiComposer>
  <UImagePreviewer v-model:open="previewOpen" :src="previewSrc" />
</template>
```

### 用量环与模型推理组合工具栏

打开 Pro 模型面板，初始选中的「深度」是末档，显示流光粒子。切换到首档「均衡」后，滑轨恢复中性底色。

```vue
<script setup lang="ts">
import {
  UAiComposer,
  UAiContextUsage,
  UAiModelPicker,
  type ChatModel,
  type ChatTokenUsage
} from '@veltra/ai'
import { computed, ref } from 'vue'

const models: ChatModel[] = [
  {
    id: 'pro',
    label: 'Pro',
    description: '多档推理模型',
    contextWindow: 128000,
    reasoningLevels: [
      { value: 'medium', label: '均衡' },
      { value: 'high', label: '深度' }
    ]
  },
  { id: 'lite', label: 'Lite', contextWindow: 32000 }
]

const model = ref('pro')
const reasoningLevel = ref<string | undefined>('high')
const usage = ref<ChatTokenUsage>({
  promptTokens: 2400,
  completionTokens: 600,
  totalTokens: 3000,
  cacheHitTokens: 1200,
  cacheMissTokens: 1200
})

const currentModel = computed(() => models.find((item) => item.id === model.value))
</script>

<template>
  <UAiComposer @send="(text) => console.log('提交：', text)">
    <template #toolbar-right="{ disabled }">
      <UAiContextUsage
        :usage="usage"
        :last-request-usage="usage"
        :context-window="currentModel?.contextWindow"
        detail
      />
      <UAiModelPicker
        v-model="model"
        v-model:reasoning-level="reasoningLevel"
        :models="models"
        :disabled="disabled"
      />
    </template>
  </UAiComposer>
</template>
```

## 注意事项

> [!WARNING]
>
> - **v3 `UAiContextPicker` 纯拾取变更**：`maxAttachmentSize` 属性与 `add-attachments` 事件已移除。组件仅派发原始 `pick-files(files: File[])`；在 `UAiComposer` 中必须把 `#toolbar-left="{ addFiles }"` 绑定到 `@pick-files="addFiles"`，文件超限/读取错误由 `UAiComposer` 的 `attachment-error` 事件统一上报。
> - **SVG 附件安全处理**：`UAiComposer.addFiles` 与 `UAiAttachments` 仅将位图格式（png/jpg/jpeg/gif/webp/bmp/avif/ico）视为图片；SVG 按纯文本源码切片提取，不转 `image/svg+xml` data URL。
> - **`UAiComposer` 默认工具栏为空**：不包含清除会话、上下文拾取、用量环与模型/推理选择器（仅 `UAiChat` 默认装配），脱离 `UAiChat` 时必须自行放入 `#toolbar-left` / `#toolbar-right`。
> - **Teleport 面板样式覆盖**：`UAiContextPicker`、`UAiContextUsage`、`UAiModelPicker`、`UAiReasoningPicker` 的面板经 `UDropdown` 挂载到全局 popper 容器，自定义样式须使用顶层选择器 `.u-ai-<name>__panel`，禁止嵌套在父容器选择器内。
> - **无 `800px` 限宽**：独立组件默认 `width: 100%`，居中限宽由宿主容器自行控制。
