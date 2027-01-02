---
title: UTreeSelect 树选择器
description: '从 @veltra/desktop 导入的树形单选下拉选择器：下拉面板内嵌 UTree，绑定所选节点的值，支持关键字过滤、禁用节点、清空与 UForm 内 field 绑定校验。未命中节点时以 text 兜底展示。'
aliases: [TreeSelect, tree-select, 树形选择器, 树形下拉]
keywords:
  [
    modelValue,
    update:text,
    filterable,
    clearable,
    disabledNode,
    labelKey,
    labelTemplate,
    valueKey,
    childrenKey,
    expandAll,
    field,
    data,
    text,
    关键字过滤,
    远程搜索,
    树形数据,
    下拉树,
    禁用节点,
    冗余文案同步,
    兜底文案,
    表单绑定
  ]
---

# UTreeSelect 树选择器

`@veltra/desktop` 导出的 `UTreeSelect` 是树形单选下拉选择器：`modelValue` 为所选节点 `valueKey` 字段的值，展示文案由 `data` 推导；支持关键字过滤、远程搜索（`data` 传函数）、禁用节点、清空，以及在 `UForm` 内由 `field` 接管绑定与校验。分工规则：从树形数据里单选一个节点值用 `UTreeSelect`；一次勾选多个节点用 `UMultiTreeSelect`；数据按层级逐级下钻且值要保留完整路径时用 `UCascade`。

## 快速上手

```vue
<script setup lang="ts">
import { UTreeSelect } from '@veltra/desktop'
import { shallowRef } from 'vue'

// 值是所选节点的 valueKey 字段值，不是节点对象
const region = shallowRef<string | number>()

const data = [
  {
    label: '浙江',
    value: 'zj',
    children: [
      { label: '杭州', value: 'hz' },
      { label: '宁波', value: 'nb' }
    ]
  },
  { label: '上海', value: 'sh', children: [{ label: '浦东', value: 'pudong' }] }
]
</script>

<template>
  <!-- 点选「杭州」后 region 为 'hz'，输入框显示「杭州」 -->
  <UTreeSelect v-model="region" :data="data" placeholder="请选择地区" />
</template>
```

独立使用（不在 `<u-form>` 内）走 `v-model`；放进 `<u-form>` 必须改用 `field` 绑定，写 `field` 后禁止再写 `v-model`。

## API 签名

```ts
// 树节点类型从本包导入：import type { TreeNode } from '@veltra/desktop'
export type ComponentSize = 'small' | 'default' | 'large'

export type BreakpointName = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

export type PresetRule = 'email' | 'phone' | 'num' | 'url' | 'idCard'

export interface ValidateRule {
  required?: boolean | string
  length?: number | [number, string]
  min?: number | [number, string]
  max?: number | [number, string]
  minLen?: number | [number, string]
  maxLen?: number | [number, string]
  match?: RegExp | [RegExp, string] | string
  preset?: PresetRule
  validator?: (value: any, data: Record<string, any>) => Promise<string> | string
}

/** 表单控件公共属性（继承自 @veltra/utils 的 FormComponentProps） */
export interface FormComponentProps {
  /** 组件尺寸 */
  size?: ComponentSize
  /** 在表单控件内时的提示 */
  tips?: string
  /** 所占列的大小 */
  span?:
    | number
    | 'full'
    | ({ [key in BreakpointName]?: 'full' | number } & { default: number | 'full' })
  /** 表单标签文字 */
  label?: string
  /** 表单项 label 宽度；number 单位 px，string 原样使用 */
  labelWidth?: string | number
  /** 表单项 label 位置；默认 'left' */
  labelPosition?: 'top' | 'left'
  /** 表单项字段：UForm 内用它绑定 model 字段 */
  field?: string
  /** 是否禁用 */
  disabled?: boolean
  /** 是否只读 */
  readonly?: boolean
  /** 校验规则 */
  rules?: ValidateRule
}

/** 树形选择器属性；TreeProps 中仅 selected / checked / selectable / checkable / data 被移除（内部固定单选；data 重声明以支持远程搜索函数） */
export interface TreeSelectProps extends FormComponentProps {
  /** 选中节点的值（valueKey 字段值），单选 */
  modelValue?: string | number
  /** 兜底展示文案：modelValue 未命中节点时展示，命中时展示节点 label */
  text?: string
  /**
   * 数据源。传入函数时启用远程搜索：函数按查询词返回匹配的树，
   * 初始以空串调用一次，输入变化以 200ms 防抖调用，此时 filterable 被强制开启
   */
  data?:
    | Record<string, any>[]
    | ((qs: string) => Promise<Record<string, any>[]> | Record<string, any>[])
  /** 标签字段名，默认 'label' */
  labelKey?: string
  /**
   * 标签展示模板
   * @description `{fieldKey}` 占位符按节点数据字段插值（支持嵌套路径取值），
   * 模板引用的字段在节点数据中取不到时整体回退 `node[labelKey]`；
   * 配置后树节点文本、选中回显与 update:text 统一渲染模板结果
   * @example '{label}（{code}）'
   */
  labelTemplate?: string
  /** 值字段名，默认 'value' */
  valueKey?: string
  /** 子级字段名，默认 'children' */
  childrenKey?: string
  /** 是否展开全部节点，默认 false */
  expandAll?: boolean
  /** 点击节点时是否展开/收缩，默认 false */
  expandOnClickNode?: boolean
  /** 返回 true 的节点不可选中；node 为构建后的树节点，可访问 node.children / node.isLeaf */
  disabledNode?: (item: Record<string, any>, node: TreeNode) => boolean
  /** 占位文字，默认 '请选择' */
  placeholder?: string
  /** 是否可清空，默认 true */
  clearable?: boolean
  /** 是否可搜索，默认 false */
  filterable?: boolean
  /** 面板最小宽度，默认 '280px' */
  minWidth?: string
  /** 面板宽度，默认跟随触发元素宽度 */
  width?: string
  /** 面板容器样式 */
  contentStyle?: CSSProperties | string
  /** 面板容器类名 */
  contentClass?: unknown
}

export interface TreeSelectEmits {
  (e: 'clear'): void
  (e: 'update:modelValue', value?: string | number): void
  /** 选中节点的完整数据对象；清空时为 undefined */
  (e: 'change', selectedData?: Record<string, any>): void
  /**
   * 选中项文案变化（用于同步父级冗余字段）。
   * 命中节点时发出 label，清空时发出 undefined；未命中节点时，
   * 传了 text 兜底则不发出（父级文案已是事实来源），未传 text 时发出 undefined；readonly 下不发出
   */
  (e: 'update:text', text?: string): void
}

/** ref 上无暴露成员（DeconstructValue 解包后的形态） */
export type TreeSelectExposed = {}
```

插槽：`default`（作用域 `{ node: TreeNode; data: Record<string, any> }`，自定义节点内容）、`prefix`（输入框前缀）。

## 参数说明

| 参数                | 类型                                                                                                 | 默认             | 必填 | 约束                                                                                                                                                                                             |
| ------------------- | ---------------------------------------------------------------------------------------------------- | ---------------- | :--: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `v-model`           | `string \| number`                                                                                   | —                |  否  | 必须等于 `data` 中某节点的 `valueKey` 字段值；清空后写入 `''`；不在 `data` 中时展示 `text` 兜底文案                                                                                              |
| `data`              | `Record<string, any>[] \| ((qs: string) => Promise<Record<string, any>[]> \| Record<string, any>[])` | `[]`             |  否  | 数组为本地数据，须一次性传入全部层级；传函数时启用远程搜索，`filterable` 强制开启，初始以空串调用一次，输入变化以 200ms 防抖调用                                                                 |
| `text`              | `string`                                                                                             | —                |  否  | 兜底展示文案：`modelValue` 未命中节点时展示（如回显数据对应节点已删除），命中时展示节点 label                                                                                                    |
| `labelKey`          | `string`                                                                                             | `'label'`        |  否  | 回显文案读取该字段；配置 `labelTemplate` 时为模板渲染结果，模板字段缺失整体回退该字段                                                                                                            |
| `labelTemplate`     | `string`                                                                                             | —                |  否  | 标签展示模板：`{fieldKey}` 占位符按节点数据字段插值（支持嵌套路径）；任一占位字段缺失 / `null` / 空串时整体回退 `labelKey` 取值。配置后树节点文本、选中回显与 `update:text` 文案统一渲染模板结果 |
| `valueKey`          | `string`                                                                                             | `'value'`        |  否  | 值比对与提交读取该字段                                                                                                                                                                           |
| `childrenKey`       | `string`                                                                                             | `'children'`     |  否  | 子级数组字段名                                                                                                                                                                                   |
| `expandAll`         | `boolean`                                                                                            | `false`          |  否  | 初始展开全部节点                                                                                                                                                                                 |
| `expandOnClickNode` | `boolean`                                                                                            | `false`          |  否  | 点击节点文本是否展开/收缩                                                                                                                                                                        |
| `disabledNode`      | `(item, node) => boolean`                                                                            | —                |  否  | 返回 `true` 的节点置灰且不可选中                                                                                                                                                                 |
| `placeholder`       | `string`                                                                                             | `'请选择'`       |  否  | 无选中值时的占位文字                                                                                                                                                                             |
| `clearable`         | `boolean`                                                                                            | `true`           |  否  | 悬停且已有选中值时显示清除按钮                                                                                                                                                                   |
| `filterable`        | `boolean`                                                                                            | `false`          |  否  | 开启后可输入关键字，按节点 `label` 做子串匹配（区分大小写；配置 `labelTemplate` 后同时匹配模板渲染结果），命中节点的祖先自动展开；`data` 传函数时强制开启（无需设置）                            |
| `minWidth`          | `string`                                                                                             | `'280px'`        |  否  | 面板最小宽度                                                                                                                                                                                     |
| `width`             | `string`                                                                                             | 跟随触发元素宽度 |  否  | 面板宽度                                                                                                                                                                                         |
| `contentStyle`      | `CSSProperties \| string`                                                                            | —                |  否  | 面板容器内联样式                                                                                                                                                                                 |
| `contentClass`      | `unknown`                                                                                            | —                |  否  | 面板容器类名                                                                                                                                                                                     |
| `size`              | `'small' \| 'default' \| 'large'`                                                                    | `'default'`      |  否  | 组件未设置时继承 `UForm` 的 `size`                                                                                                                                                               |
| `label`             | `string`                                                                                             | —                |  否  | 标签文字，仅 `UForm` / `UFormItem` 内生效                                                                                                                                                        |
| `field`             | `string`                                                                                             | —                |  否  | `UForm` 内必须用它绑定字段；写了 `field` 禁止再写 `v-model`                                                                                                                                      |
| `rules`             | `ValidateRule`                                                                                       | —                |  否  | 校验规则，仅 `UForm` 内生效                                                                                                                                                                      |
| `tips`              | `string`                                                                                             | —                |  否  | 表单内提示文字，仅 `UForm` 内生效                                                                                                                                                                |
| `span`              | `number \| 'full' \| 响应式对象`                                                                     | —                |  否  | 所占列宽，仅 `UForm` 内生效                                                                                                                                                                      |
| `disabled`          | `boolean`                                                                                            | `false`          |  否  | 未设置时继承 `UForm` 的 `disabled`                                                                                                                                                               |
| `readonly`          | `boolean`                                                                                            | `false`          |  否  | 未设置时继承 `UForm` 的 `readonly`；只读时渲染为纯文本                                                                                                                                           |

## 方法与事件

| 事件                | payload                              | 触发时机                                                                                                                                                                                             |
| ------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `update:modelValue` | `value?: string \| number`           | 点选节点或清空；清空时为 `''`                                                                                                                                                                        |
| `change`            | `selectedData?: Record<string, any>` | 点选节点（payload 为节点完整数据对象）或清空（payload 为 `undefined`）                                                                                                                               |
| `update:text`       | `text?: string`                      | 命中节点时为节点展示文案（配置 `labelTemplate` 时为模板渲染结果）；清空时为 `undefined`；未命中且传了 `text` 时不发出（父级文案即事实来源），未传 `text` 时发出 `undefined`；`readonly` 下一律不发出 |
| `clear`             | —                                    | 点击清除按钮                                                                                                                                                                                         |

组件 ref 上没有可调用的暴露方法。

## 典型示例

### 自定义字段名 + 过滤 + 禁用节点

```vue
<script setup lang="ts">
import { UTreeSelect } from '@veltra/desktop'
import { shallowRef } from 'vue'

const deptId = shallowRef<number>()

const departments = [
  {
    name: '技术部',
    id: 1,
    subs: [
      { name: '前端组', id: 11 },
      { name: '后端组', id: 12, disabled: true }
    ]
  }
]

// 返回 true 的节点不可选中
function disabledNode(item: Record<string, any>) {
  return item.disabled === true
}
</script>

<template>
  <UTreeSelect
    v-model="deptId"
    :data="departments"
    label-key="name"
    value-key="id"
    children-key="subs"
    :disabled-node="disabledNode"
    filterable
    expand-all
  >
    <!-- 默认插槽自定义节点渲染，data 为原始数据项 -->
    <template #default="{ data }">{{ data.name }}（{{ data.id }}）</template>
  </UTreeSelect>
</template>
```

### UForm 内 field 绑定与必填校验

```vue
<script setup lang="ts">
import { UForm, UTreeSelect } from '@veltra/desktop'
import { reactive } from 'vue'

const form = reactive({ region: '' })

const data = [
  { label: '华东', value: 'east', children: [{ label: '上海', value: 'sh' }] },
  { label: '华南', value: 'south', children: [{ label: '广州', value: 'gz' }] }
]
</script>

<template>
  <!-- 表单内用 field 接管绑定与校验，禁止再写 v-model -->
  <UForm :model="form">
    <UTreeSelect label="地区" field="region" :data="data" :rules="{ required: '请选择地区' }" />
  </UForm>
</template>
```

### 同步冗余文案与未命中兜底（v-model:text）

```vue
<script setup lang="ts">
import { UTreeSelect } from '@veltra/desktop'
import { reactive } from 'vue'

// text 是冗余文案：命中节点时组件把它同步为节点 label；未命中节点时（如节点已删除）展示 text 兜底
const form = reactive({ code: 'chaoyang', text: '旧文案' })

const data = [
  {
    label: '北京',
    value: 'beijing',
    children: [
      { label: '朝阳区', value: 'chaoyang' },
      { label: '海淀区', value: 'haidian' }
    ]
  }
]
</script>

<template>
  <UTreeSelect v-model="form.code" v-model:text="form.text" :data="data" expand-all clearable />
  <p>值：{{ form.code || '—' }}；文案：{{ form.text || '—' }}</p>
</template>
```

### 远程搜索（data 传函数）

```vue
<script setup lang="ts">
import { UTreeSelect } from '@veltra/desktop'
import { shallowRef } from 'vue'

const regionId = shallowRef<string | number>()

// data 传函数即远程搜索：filterable 自动开启，初始以空串调用一次，输入变化以 200ms 防抖调用
// 函数必须能处理空串（返回默认树），请求失败自行 catch 返回 []
async function searchRegion(qs: string) {
  try {
    const res = await fetch(`/api/regions?q=${encodeURIComponent(qs)}`)
    return (await res.json()) as Record<string, any>[]
  } catch {
    return []
  }
}
</script>

<template>
  <!-- 搜索请求期间面板内显示加载态；返回的树按 valueKey 匹配回显 -->
  <UTreeSelect v-model="regionId" :data="searchRegion" placeholder="输入关键字搜索地区" />
</template>
```

远程搜索返回的树应保留命中节点的祖先链（返回的是子树，组件按返回结果整棵替换展示，并把结果自动展开）。

### 节点文本模板（labelTemplate）

```vue
<script setup lang="ts">
import { UTreeSelect } from '@veltra/desktop'
import { shallowRef } from 'vue'

const deptId = shallowRef<string | number>()

const departments = [
  {
    label: '研发中心',
    code: 'RD',
    value: 'rd',
    children: [
      { label: '前端组', code: 'FE', value: 'fe' },
      { label: '后端组', value: 'be' } // 缺 code：节点整体回退展示 labelKey 字段「后端组」
    ]
  }
]
</script>

<template>
  <!-- 节点与选中回显展示「研发中心（RD）」；过滤输入 RD 可命中 -->
  <UTreeSelect v-model="deptId" :data="departments" label-template="{label}（{code}）" filterable />
</template>
```

## 注意事项

> [!WARNING]
>
> - 在 `<u-form>` 内必须用 `field` 绑定字段，禁止再写 `v-model`。
> - `v-model` 的值是节点 `valueKey` 字段值（`string | number`），不是节点对象，也不是路径字符串。
> - 展示文案由 `data` 反查推导，未命中节点时展示 `text` 兜底文案；同步冗余文案用 `v-model:text`（或 `@update:text`）。未命中且传了 `text` 时组件不发送该事件（父级文案即事实来源），未传 `text` 时发出 `undefined`；`readonly` 下一律不发送。
> - `data` 传数组时没有懒加载：必须一次性传入全部层级，本库不存在 `load` / `lazy` 属性（不要套用 Element `el-tree-select` 的懒加载写法）；需要按查询词从服务端取数时把 `data` 写成函数。
> - 内部固定单选（`selectable`）；继承自 `TreeProps` 的 `checkStrictly` / `checkOnClickNode` 在本组件不生效，勾选行为属于 `UMultiTreeSelect`。
> - `clearable` 默认 `true`，清空后 `modelValue` 为 `''`，不是 `undefined`。
> - 字段名用顶层 `labelKey` / `valueKey` / `childrenKey` 属性配置，不是 Ant Design 的 `fieldNames` 对象，也不是 `el-tree` 的 `props="{ label, children }"` 对象。
> - `data` 传数组时 `filterable` 是对已传入数据的本地过滤（`label` 子串匹配、区分大小写）；本库没有 `remote-method` 属性，远程搜索用 `data` 传函数（自 1.8.0 起）。
> - `data` 传函数时初始以空串 `''` 调用一次，函数必须能处理空串；搜索请求期间面板内显示加载态，组件内置竞态守卫，慢的旧响应不会覆盖新查询的结果（自 1.8.0 起）。
> - 配置 `labelTemplate` 后（自 1.13.0 起）：树节点文本、选中回显与 `update:text` 文案统一渲染模板结果；模板引用字段任一缺失 / `null` / 空串时整体回退 `labelKey` 取值；`filterable` 本地过滤对原始 `label` 与模板渲染结果任一 `includes` 命中即匹配；提供默认插槽时插槽内容优先于模板。

## 常见问题

### 设置了 `modelValue` 但输入框不回显

原因：值与 `data` 中节点的 `valueKey` 字段值不相等（类型不一致或拼写错误），回显文案靠按值反查 `data` 得到。修复：保证值类型与字段值完全一致。

```ts
// data 中 valueKey 为数字时，绑定值也必须是数字
const selected = shallowRef<number>(2) // 传 '2' 字符串不会回显
```
