---
title: URichTextEditor 富文本编辑器
description: '基于 Lexical 0.53 封装的富文本编辑器：v-model 绑定 HTML 或 EditorState JSON，内置标题、加粗、列表、引用、链接弹层与图片能力（upload 上传取地址 / base64 内联，未配置则不出现图片入口），支持占位文本、自定义工具栏、图片选中拖拽缩放、禁用只读与表单集成。'
aliases: [RichTextEditor, rich-text-editor, 富文本, RTE, 所见即所得编辑器, Lexical 封装]
keywords:
  [
    'update:modelValue',
    modelValue,
    format,
    toolbar,
    placeholder,
    image,
    upload,
    base64,
    maxSize,
    onError,
    ToolbarItem,
    RichTextFormat,
    RichTextImageConfig,
    RichTextImageUploader,
    RichTextImageError,
    html,
    json,
    工具栏配置,
    插入链接,
    链接弹层,
    编辑链接,
    移除链接,
    插入图片,
    图片上传,
    图片地址,
    图片渲染,
    base64图片,
    dataURL,
    blob,
    粘贴图片,
    拖拽图片,
    图片缩放,
    占位文本,
    撤销重做
  ]
---

# URichTextEditor 富文本编辑器

`@veltra/desktop` 导出 `URichTextEditor`（基于 Lexical 0.53 封装）与类型 `RichTextFormat`、`ToolbarItem`、`RichTextImageConfig`、`RichTextImageUploader`、`RichTextImageError`。`v-model` 绑定字符串，`format` 决定序列化格式（默认 `'html'`），`toolbar` 按数组顺序配置工具栏按钮。图片能力默认关闭：只有 `image` 配置了 `upload` 或 `base64` 才出现图片按钮，粘贴 / 拖拽图片文件也才生效。

## 快速上手

```vue
<script setup lang="ts">
import { URichTextEditor } from '@veltra/desktop'
import { shallowRef } from 'vue'

// format 默认 'html'，v-model 绑定 HTML 字符串
const content = shallowRef('<p>Hello</p>')
</script>

<template>
  <u-rich-text-editor v-model="content" placeholder="请输入内容" />
  <!-- => 用户加粗一段文字后 content.value 形如 '<p>Hello<strong>World</strong></p>' -->
</template>
```

## API 签名

```ts
/** v-model 数据格式 */
export type RichTextFormat = 'html' | 'json'

/** 图片上传函数：接收文件，返回 <img src> 可用的地址（http(s) 链接、相对路径、data URL） */
export type RichTextImageUploader = (file: File) => Promise<string>

/** 单张图片插入失败 */
export interface RichTextImageError {
  file: File
  /** 可直接展示给用户的原因 */
  reason: string
}

/** 图片能力配置；image 不传或传 false 时不提供任何图片插入入口 */
export interface RichTextImageConfig {
  /** 上传函数：文件落到服务器后返回访问地址 */
  upload?: RichTextImageUploader
  /** 不经服务端，直接读成 base64 data URL 写入内容；与 upload 同时配置时 base64 优先 */
  base64?: boolean
  /** 单个文件大小上限（字节），默认 10485760（10MB） */
  maxSize?: number
  /** 插入失败（超限 / 上传报错）回调，缺省只打印到控制台 */
  onError?: (error: RichTextImageError) => void
}

/** 工具栏项；'|' 为分隔符，其余为按钮 */
export type ToolbarItem =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'code'
  | 'heading'
  | 'bullet-list'
  | 'ordered-list'
  | 'blockquote'
  | 'code-block'
  | 'link'
  | 'image'
  | 'undo'
  | 'redo'
  | '|'

export interface RichTextEditorProps {
  /** 绑定内容字符串，格式由 format 决定。undefined 视同空内容 */
  modelValue?: string
  /** 数据格式：'html'（默认）或 'json'（Lexical EditorState 的 JSON 序列化） */
  format?: RichTextFormat
  /** 工具栏配置，按数组顺序渲染；空数组时不渲染工具栏。默认见下方 DEFAULT_TOOLBAR */
  toolbar?: ToolbarItem[]
  /** 占位文本，仅当文档只有唯一一个空段落时显示。默认 '' */
  placeholder?: string
  /**
   * 图片能力。默认 false（关闭）。
   * 只有配置 upload 或 base64 才允许插入图片，否则 'image' 工具栏项不渲染、粘贴与拖拽图片文件不生效
   */
  image?: false | RichTextImageConfig
  /** 组件尺寸 */
  size?: 'small' | 'default' | 'large'
  /** 表单标签文字，仅在 UForm 内生效 */
  label?: string
  /** 表单字段名；在 UForm 内用 field 绑定 model，此时禁止再写 v-model */
  field?: string
  /** 所占列大小，仅在 UForm 内生效 */
  span?:
    | number
    | 'full'
    | ({ [key in 'xs' | 'sm' | 'md' | 'lg' | 'xl']?: 'full' | number } & {
        default: number | 'full'
      })
  /** 在表单控件内时的提示，仅在 UForm 内生效 */
  tips?: string
  /** 禁用（编辑区不可写，工具栏按钮禁用）。默认 false；未设置时优先继承 UForm 的 disabled */
  disabled?: boolean
  /** 只读（编辑区不可写，工具栏整体不渲染）。默认 false；未设置时优先继承 UForm 的 readonly */
  readonly?: boolean
  /** 校验规则，仅在 UForm 内生效 */
  rules?: ValidateRule
}

export interface RichTextEditorEmits {
  (e: 'update:modelValue', value: string): void
}

/** toolbar 未设置时的默认值 */
export const DEFAULT_TOOLBAR: ToolbarItem[] = [
  'undo',
  'redo',
  '|',
  'heading',
  '|',
  'bold',
  'italic',
  'underline',
  'strikethrough',
  '|',
  'bullet-list',
  'ordered-list',
  '|',
  'blockquote',
  '|',
  'link',
  '|',
  'image'
]
```

## 参数说明

| 参数          | 类型                              | 默认              | 必填 | 约束                                                                        |
| ------------- | --------------------------------- | ----------------- | :--: | --------------------------------------------------------------------------- |
| `modelValue`  | `string`                          | `''`（空内容）    |  否  | 格式必须与 `format` 一致；不匹配时按空内容处理，不抛错                      |
| `format`      | `'html' \| 'json'`                | `'html'`          |  否  | 切换 `format` 不会转换已有内容，必须初始就定好                              |
| `toolbar`     | `ToolbarItem[]`                   | `DEFAULT_TOOLBAR` |  否  | 元素仅限 14 个枚举值；`'\|'` 渲染分隔符；空数组不渲染工具栏                 |
| `placeholder` | `string`                          | `''`              |  否  | 仅当文档是「唯一一个空段落」时显示；插入空列表 / 引用后立即消失             |
| `image`       | `false \| RichTextImageConfig`    | `false`           |  否  | 必须含 `upload` 或 `base64`，否则视同关闭；关闭时无图片按钮、不处理图片文件 |
| `size`        | `'small' \| 'default' \| 'large'` | `'default'`       |  否  | 优先级：组件 props > UForm > 全局配置 > `'default'`                         |
| `label`       | `string`                          | —                 |  否  | 仅 UForm 内生效                                                             |
| `field`       | `string`                          | —                 |  否  | 仅 UForm 内生效；设置后禁止再写 `v-model`                                   |
| `span`        | `number` / `'full'` / 对象        | —                 |  否  | 仅 UForm 内生效；对象键为 `xs`/`sm`/`md`/`lg`/`xl` 加必填 `default`         |
| `tips`        | `string`                          | —                 |  否  | 仅 UForm 内生效                                                             |
| `disabled`    | `boolean`                         | `false`           |  否  | 工具栏按钮变为禁用态；图片选中与缩放同时禁用                                |
| `readonly`    | `boolean`                         | `false`           |  否  | 工具栏整体不渲染；链接点击改为新窗口打开                                    |
| `rules`       | `ValidateRule`                    | —                 |  否  | 仅 UForm 内生效                                                             |

`RichTextImageConfig` 各字段：

| 字段      | 类型                                  | 默认       | 必填 | 约束                                                               |
| --------- | ------------------------------------- | ---------- | :--: | ------------------------------------------------------------------ |
| `upload`  | `(file: File) => Promise<string>`     | —          |  否  | 返回值直接写入 `<img src>`；reject 时移除该占位图并回调 `onError`  |
| `base64`  | `boolean`                             | `false`    |  否  | 为 `true` 时用 `FileReader` 读成 data URL，不上传；优先于 `upload` |
| `maxSize` | `number`                              | `10485760` |  否  | 单位字节；超过的文件不插入，直接回调 `onError`                     |
| `onError` | `(error: RichTextImageError) => void` | —          |  否  | 缺省时错误只打印到控制台                                           |

## 方法与事件

- `update:modelValue(value: string)`：输入、删除、工具栏操作或图片上传完成后触发；`value` 按 `format` 序列化（`'html'` 用 `$generateHtmlFromNodes`，`'json'` 用 `JSON.stringify(editorState.toJSON())`）。IME 组字进行中不触发，组字结束后同步；图片上传进行中不触发，全部批次结束后统一同步一次，因此 `v-model` 不会出现 `blob:` 预览地址。
- 组件不暴露任何 ref 方法，图片在插入时即完成地址替换，宿主无需在提交前做额外处理。
- 内置行为：
  - 撤销历史上限 300 步。
  - `'heading'` 渲染为「正文 / 标题 1~6」下拉。
  - `'link'` 打开内置弹层（不是浏览器原生 `prompt`）。见「典型示例 · 链接」。
  - 点击链接一律在新窗口打开，编辑态与只读态行为一致；`contenteditable` 里的 `<a>` 默认会整页导航，组件已拦下。按住鼠标拖选链接文字时不打开窗口（只选中文字）。
  - `'image'` 按钮弹出系统文件选择（`accept="image/*"` 多选）；粘贴与拖拽图片文件等价。
  - `'code'` 是行内代码格式；`'code-block'` 只渲染按钮，点击不执行格式化。
- 链接弹层行为：
  - 选区在链接内时按钮标题为「编辑链接」，弹层回显原地址与新窗口开关，并提供「移除链接」。
  - 选区非空时包裹选中文字，此时不显示「显示文字」输入框。
  - 选区折叠（没有选中文字）时显示「显示文字」输入框，留空则用链接地址本身作为文字。
  - 地址自动补协议：`example.com` → `https://example.com`，`/path`、`#anchor` 保持原样，含 `@` 补 `mailto:`。
  - 确认后编辑器重新获得焦点；`Esc`、点击弹层外部、点击「取消」都关闭弹层且不修改内容。
- 图片行为：
  - 插入瞬间以本地 `blob:` 预览占位，并盖半透明遮罩与旋转指示（`.u-rte-image-wrap.is-uploading`）；地址替换完成后遮罩与指示自动移除。
  - `base64: true` 时地址是 `data:` URL，`upload` 时是 `upload` 的返回值。两者都直接写进 `v-model` 的 HTML / JSON。
  - 单张失败只移除该占位图，不影响同批其它图片。
  - 图片选中与缩放（`image` 开启且非 `disabled` / `readonly`）：点击图片选中（描边 + 右下角缩放手柄），拖拽手柄等比调整（最小 24px，最大不超过编辑区内容宽度），松手后尺寸写入节点并保持选中；`Esc` 取消选中；选中状态按 `Backspace` / `Delete` 删除图片。尺寸随序列化输出——`format="html"` 导出 `<img>` 的 `width` / `height` 属性（未调整过的不输出），`format="json"` 为节点 `width` / `height` 字段。

## 典型示例

### 配置图片上传

`upload` 返回什么就写入 `src` 什么：服务器地址、CDN 地址、相对路径都可以。

```vue
<script setup lang="ts">
import { message, URichTextEditor } from '@veltra/desktop'
import type { RichTextImageConfig } from '@veltra/desktop'
import { shallowRef } from 'vue'

const content = shallowRef('')

const image: RichTextImageConfig = {
  upload: async (file) => {
    const form = new FormData()
    form.append('file', file)
    const res = await fetch('/api/upload', { method: 'POST', body: form })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as { url: string }
    return data.url
  },
  maxSize: 5 * 1024 * 1024,
  onError: ({ reason }) => message.error(reason)
}
</script>

<template>
  <u-rich-text-editor v-model="content" :image="image" />
  <!-- => 插入图片后 content.value 形如 '<p><img class="u-rte-image" src="/uploads/a.png" alt="a.png"></p>' -->
</template>
```

### 图片直接用 base64 内联

不需要服务端时把文件读成 data URL 写进内容。适合作头像、签名等小图；大图会显著撑大 `v-model` 字符串，用 `maxSize` 限制。

```vue
<script setup lang="ts">
import { URichTextEditor } from '@veltra/desktop'
import { shallowRef } from 'vue'

const content = shallowRef('')
</script>

<template>
  <u-rich-text-editor v-model="content" :image="{ base64: true, maxSize: 200 * 1024 }" />
  <!-- => 插入图片后 content.value 含 src="data:image/png;base64,iVBORw0..." -->
</template>
```

### 链接

选中文字后点链接按钮即可包裹；没有选中文字时以「显示文字」新建链接。

```vue
<script setup lang="ts">
import { URichTextEditor } from '@veltra/desktop'
import { shallowRef } from 'vue'

const content = shallowRef('<p>访问 <strong>示例站点</strong> 查看更多</p>')
</script>

<template>
  <u-rich-text-editor v-model="content" />
  <!-- 选中「示例站点」→ 点链接按钮 → 填 https://example.com → 确定
       => content.value 形如 '<p>访问 <a href="https://example.com" target="_blank"
          rel="noopener noreferrer" class="u-rte-link"><strong>示例站点</strong></a> 查看更多</p>' -->
</template>
```

### 自定义工具栏

```vue
<script setup lang="ts">
import { URichTextEditor } from '@veltra/desktop'
import { shallowRef } from 'vue'

const content = shallowRef('<p>公告正文</p>')
</script>

<template>
  <!-- 只保留标题、加粗、斜体、无序列表与链接 -->
  <u-rich-text-editor
    v-model="content"
    :toolbar="['heading', '|', 'bold', 'italic', '|', 'bullet-list', '|', 'link']"
    placeholder="请输入公告内容"
  />
</template>
```

### JSON 格式保存与回显

```vue
<script setup lang="ts">
import { URichTextEditor } from '@veltra/desktop'
import { shallowRef } from 'vue'

// format="json" 时 v-model 是 Lexical EditorState 的 JSON 字符串
const state = shallowRef(
  '{"root":{"children":[{"children":[],"direction":null,"format":"","indent":0,"type":"paragraph","version":1}],"direction":null,"format":"","indent":0,"type":"root","version":1}}'
)
</script>

<template>
  <u-rich-text-editor v-model="state" format="json" placeholder="请输入内容" />
</template>
```

### 在 UForm 中使用

```vue
<script setup lang="ts">
import { UForm, URichTextEditor } from '@veltra/desktop'
import { reactive } from 'vue'

const formData = reactive({ content: '' })

function submit() {
  // formData.content 为 HTML 字符串
  console.log(formData.content) // => '<p>正文</p>'
}
</script>

<template>
  <u-form :model="formData">
    <u-rich-text-editor
      label="正文"
      field="content"
      placeholder="请输入富文本内容"
      :rules="{ required: true }"
    />
  </u-form>
</template>
```

## 注意事项

> [!WARNING]
>
> - 本库组件是 `URichTextEditor`，从 `@veltra/desktop` 导入；`lexical` 与 `@lexical/*`（`^0.53.0`）是 `@veltra/desktop` 的 `dependencies`，安装时自动带上，禁止手动安装其他版本的 Lexical。
> - 在 UForm 中必须使用 `field` 绑定 model；已有 `field` 时禁止再写 `v-model`。
> - `format="json"` 的 `v-model` 是 Lexical EditorState 的 JSON 序列化，不是自定义 schema；HTML 字符串与 JSON 字符串禁止互灌，格式不匹配时解析失败按空内容处理（一个空段落），不抛错。
> - **图片能力默认关闭（v2.7 起）**：`image` 默认 `false`，只写 `:image="true"` 不生效，必须传 `{ upload }` 或 `{ base64: true }`。存量页面若原先依赖 `image` 默认开启的粘贴插图，需显式配置。
> - **`image` 的类型从 `boolean` 改为 `false | RichTextImageConfig`（v2.7 起）**：`RichTextEditorExposed` 与 ref 上的 `uploadImages` 已移除，图片在插入时就换成正式地址，`v-model` 里不会再出现待上传的 `blob:` 地址。
> - 图片延迟上传不再需要：「提交前统一 uploadImages」的用法请改成 `image.upload`，组件在插入时逐张上传，上传中不写 `v-model`。
> - `placeholder` 只在文档是「唯一一个空段落」时显示。插入空列表、空引用或图片后即消失，不再与块级内容重叠（v2.7 修复）。
> - `'link'` 走内置弹层，不是浏览器原生 `prompt`（v2.7 起）；程序化设置链接用 Lexical 的 `TOGGLE_LINK_COMMAND`，组件已注册该命令的监听。
> - 工具栏项 `'code'` 是行内代码格式；`'code-block'` 当前只渲染按钮，点击无效果，需要代码块的页面改用 `UCodeEditor`。
> - 点击链接在新窗口打开（不区分编辑态 / 只读态）：`contenteditable` 里的 `<a>` 默认会整页导航，组件已统一拦下并改走 `window.open`。拖选链接文字不会触发打开；需要在当前页打开时自行去掉 `<a>` 或改用其他交互。
> - 缩放后的图片导出为带 `width` / `height` 属性的 `<img>`：宿主页面渲染保存的 HTML 时按属性尺寸显示；宿主若对 `img` 设置了全局 CSS（如 `img { width: 100% }`），CSS 优先级高于属性，会覆盖编辑时设定的尺寸。
> - 组件颜色依赖 `--u-*` 主题 token：应用入口必须 `import '@veltra/styles/normalize'` 并调用 `@veltra/styles/theme` 的 `loadTheme()`。

## 常见问题

### 工具栏没有图片按钮

`image` 没配或只写了 `true`（不带 `upload` / `base64`）。修复：

```vue
<template>
  <!-- 错误：image: true 不含上传方式，等同于关闭 -->
  <u-rich-text-editor v-model="content" :image="true" />

  <!-- 正确：给出上传函数或 base64 -->
  <u-rich-text-editor v-model="content" :image="{ upload: uploadImageApi }" />
</template>
```

### 粘贴图片没有反应

同上：图片粘贴只在 `image` 配置了 `upload` 或 `base64` 时处理。另外 `disabled` / `readonly` 状态下也不处理。

### 上传后图片显示裂图

`upload` 返回的地址浏览器取不到。检查两点：返回值是可访问的绝对或相对 URL（不是 `blob:`）；跨域图片需要服务端允许该来源。

### 插入链接没有反应

v2.7 之前的版本只注册了 `LinkNode` 而没注册 `TOGGLE_LINK_COMMAND` 监听，点击链接按钮静默失效。升级到 v2.7 后修复；自定义命令（`editor.dispatchCommand(TOGGLE_LINK_COMMAND, url)`）也需要组件挂载完成后才可用。

### 占位文本与列表 / 引用重叠

v2.7 之前的判空用 `getTextContent().trim()`，空列表的文本内容是若干换行符，trim 后为空，被误判成空文档导致占位文本不消失。升级到 v2.7 后改为按块级结构判空。

### 保存的 JSON 回显为空

`v-model` 值与 `format` 不匹配（例如把 HTML 字符串灌进 `format="json"`）。修复：确认存库与回显用同一 `format`；存量 HTML 数据需先转换，组件不做格式转换。
