---
title: UToolbar 工具栏
description: '@veltra/desktop 导出的胶囊工具栏组件，独立渲染轻量图标/图文按钮与分隔线；支持一维 items 与 | 分隔线、懒挂共享 Tooltip、禁用态、悬浮阴影开关、横纵布局、横向 macOS Dock 靠近放大动效，并随 loadTheme 全局开关自动切换毛玻璃质感。'
aliases: [Toolbar, Dock, ToolBar, 工具栏, 悬浮工具栏, 胶囊工具栏]
keywords:
  [
    UToolbar,
    ToolbarProps,
    ToolbarEmits,
    ToolbarEntry,
    ToolbarActionItem,
    ToolbarDirection,
    magnify,
    shadow,
    direction,
    items,
    工具栏,
    分隔线,
    悬浮胶囊,
    毛玻璃,
    放大动效
  ]
---

# UToolbar 工具栏

`@veltra/desktop` 导出 `UToolbar`。它渲染一个胶囊形工具栏容器，基于一维 `items` 渲染独立样式的操作项与 `'|'` 分隔线，不复用 `UButton` 及其样式；悬停时以文字/图标主色高亮反馈而不改变背景，支持横向图文与纵向纯图标布局、悬浮阴影开关、按需懒挂共享 `UTip` 提示、横向 Dock 靠近放大动效，并随 `@veltra/styles/theme` 的 `loadTheme()` 全局 `glass` 开关自动切换毛玻璃表面质感。

## 快速上手

```vue
<script setup lang="ts">
import { UToolbar, type ToolbarActionItem, type ToolbarEntry } from '@veltra/desktop'
import '@veltra/styles/normalize'
import { Calendar, House, Message, Setting } from '@veltra/icons/normal'
import { loadTheme, lightTheme } from '@veltra/styles/theme'
import { ref } from 'vue'

loadTheme(lightTheme)

const lastAction = ref('无')
const items: ToolbarEntry[] = [
  { key: 'home', icon: House, tip: '首页' },
  { key: 'mail', icon: Message, tip: '消息' },
  { key: 'calendar', icon: Calendar, tip: '日程' },
  '|',
  { key: 'setting', icon: Setting, tip: '设置' }
]

function onItemClick(item: ToolbarActionItem) {
  lastAction.value = item.key // => 点击「设置」时输出 'setting'
}
</script>

<template>
  <u-toolbar :items="items" @click="onItemClick" />
</template>
```

视觉初始化前提：应用入口必须 `import '@veltra/styles/normalize'` 并调用 `@veltra/styles/theme` 的 `loadTheme()`，否则 `--u-*` token 为空、工具栏无颜色与阴影；`loadTheme(theme, { glass: true })`（首次默认 `true`）时工具栏呈现毛玻璃质感，设为 `false` 时自动回退为纯底色。

## API 签名

```ts
import type { Component } from 'vue'

/** 工具栏排列方向 */
export type ToolbarDirection = 'horizontal' | 'vertical'

/** 工具栏操作项 */
export interface ToolbarActionItem {
  /** 唯一标识，必填 */
  key: string
  /** 图标组件，传 @veltra/icons/normal 中的图标 */
  icon?: Component
  /** 按钮文字；仅在 direction='horizontal' 时渲染，纵排时若未传 tip 会自动转为提示文案 */
  label?: string
  /** 悬浮提示文案；不渲染文字时同时用作 aria-label */
  tip?: string
  /** 是否禁用该项，默认 false */
  disabled?: boolean
}

/** 工具项联合类型：操作项或 '|' 分隔线 */
export type ToolbarEntry = ToolbarActionItem | '|'

/** 工具栏组件属性 */
export interface ToolbarProps {
  /** 工具项一维数组（用 '|' 插入分隔线），默认 [] */
  items?: ToolbarEntry[]
  /** 排列方向，默认 'horizontal'；'vertical' 仅渲染图标、不启用放大动效 */
  direction?: ToolbarDirection
  /** 组件尺寸，默认 'default'（未传时继承 UConfig 全局 size） */
  size?: 'small' | 'default' | 'large'
  /** 是否显示悬浮阴影，默认 true */
  shadow?: boolean
  /** 是否开启 macOS Dock 风格鼠标靠近放大动效（仅 direction='horizontal' 生效，峰值倍率固定 1.4），默认 false */
  magnify?: boolean
}

export interface ToolbarEmits {
  /** 任一非禁用操作项被点击时触发 */
  (e: 'click', item: ToolbarActionItem, event: MouseEvent): void
}
```

插槽：具名插槽 `item`（`<template #item="{ item, index }">`），作用域为 `{ item: ToolbarActionItem; index: number }`（`index` 为该项在 `items` 数组中的原始索引）。

## 参数说明

| 参数        | 类型                              | 默认           | 必填 | 约束                                                                                                     |
| ----------- | --------------------------------- | -------------- | :--: | -------------------------------------------------------------------------------------------------------- |
| `items`     | `ToolbarEntry[]`                  | `[]`           |  否  | 仅接收一维数组；传入字符串 `'                                                                            | '` 渲染分隔线 |
| `direction` | `'horizontal' \| 'vertical'`      | `'horizontal'` |  否  | 横向可渲染 `label` 与启用 `magnify`（Tip 朝上）；纵向强制隐藏 `label`、禁用 `magnify`（Tip 朝右）        |
| `size`      | `'small' \| 'default' \| 'large'` | `'default'`    |  否  | 控制内边距、操作项高度（28/36/44px）、图标与字号；未传时回落全局 `useConfig().config.size`               |
| `shadow`    | `boolean`                         | `true`         |  否  | `true` 渲染悬浮阴影（`--u-shadow-lg`）；内联嵌入顶栏/卡片时传 `false` 关闭阴影                           |
| `magnify`   | `boolean`                         | `false`        |  否  | 仅 `direction='horizontal'` 生效，峰值放大倍率固定 `1.4`；纵向或 `prefers-reduced-motion: reduce` 下停用 |

## 方法与事件

| 事件    | 签名                                               | 说明                       |
| ------- | -------------------------------------------------- | -------------------------- |
| `click` | `(item: ToolbarActionItem, e: MouseEvent) => void` | 点击非禁用操作项时同步触发 |

组件不 `defineExpose` 任何属性或方法。

## 典型示例

### 图文混合、分隔线与禁用态

```vue
<script setup lang="ts">
import { UToolbar, type ToolbarActionItem, type ToolbarEntry } from '@veltra/desktop'
import '@veltra/styles/normalize'
import { Copy, Delete, Edit, Star } from '@veltra/icons/normal'
import { loadTheme, lightTheme } from '@veltra/styles/theme'
import { ref } from 'vue'

loadTheme(lightTheme)

const lastAction = ref('未操作')

const items: ToolbarEntry[] = [
  { key: 'edit', icon: Edit, label: '编辑', tip: '编辑内容' },
  { key: 'copy', icon: Copy, label: '复制', tip: '复制选区' },
  '|',
  { key: 'star', icon: Star, tip: '收藏' },
  { key: 'delete', icon: Delete, tip: '删除', disabled: true }
]

function onClick(item: ToolbarActionItem) {
  lastAction.value = item.key // => 点击「编辑」输出 'edit'
}
</script>

<template>
  <u-toolbar :items="items" size="small" :shadow="false" @click="onClick" />
</template>
```

### 横向 Dock 放大与纵向纯图标

```vue
<script setup lang="ts">
import '@veltra/styles/normalize'
import { UToolbar, type ToolbarActionItem, type ToolbarEntry } from '@veltra/desktop'
import { House, Search, Setting } from '@veltra/icons/normal'
import { loadTheme, lightTheme } from '@veltra/styles/theme'

loadTheme(lightTheme)

const items: ToolbarEntry[] = [
  { key: 'home', icon: House, label: '首页' },
  { key: 'search', icon: Search, label: '搜索' },
  '|',
  { key: 'setting', icon: Setting, label: '设置' }
]

function handleClick(item: ToolbarActionItem) {
  console.log(item.key) // => 输出被点击项的 key
}
</script>

<template>
  <!-- 横向开启 Dock 放大动效 -->
  <u-toolbar :items="items" magnify @click="handleClick" />

  <!-- 纵向自动隐藏 label 并转为右侧 Tooltip，不启用放大 -->
  <u-toolbar :items="items" direction="vertical" @click="handleClick" />
</template>
```

### 自定义 #item 插槽渲染徽标

```vue
<script setup lang="ts">
import { UToolbar, type ToolbarActionItem, type ToolbarEntry } from '@veltra/desktop'
import '@veltra/styles/normalize'
import { House, Message } from '@veltra/icons/normal'
import { loadTheme, lightTheme } from '@veltra/styles/theme'
import { ref } from 'vue'

loadTheme(lightTheme)

const unreadCount = ref(3)
const items: ToolbarEntry[] = [
  { key: 'home', icon: House, tip: '首页' },
  { key: 'mail', icon: Message, tip: '未读消息' }
]

function onSelect(item: ToolbarActionItem) {
  if (item.key === 'mail') unreadCount.value = 0 // => 点击消息清空未读角标
}
</script>

<template>
  <u-toolbar :items="items" @click="onSelect">
    <template #item="{ item, index }">
      <component :is="item.icon" />
      <span v-if="item.key === 'mail' && unreadCount > 0">{{ unreadCount }}</span>
      <span v-else>#{{ index }}</span>
    </template>
  </u-toolbar>
</template>
```

## 注意事项

> [!WARNING]
>
> - `@veltra/desktop` 已移除旧的 `UButtonGroup` 组件；紧凑工具栏与图标按钮组场景改用 `UToolbar`，并列语义色常规按钮直接使用 `USpace` 包裹 `UButton`。
> - `UToolbar` 的联合项类型名为 `ToolbarEntry`（`@veltra/desktop` 中的 `ToolbarItem` 是 `URichTextEditor` 的富文本工具栏按钮枚举，不要混用）。
> - `UToolbar` 只接收一维 `items` 数组，分隔线直接传字符串 `'|'`，不支持二维分组数组或 `{ divider: true }` 对象。
> - `UToolbar` 不维护点击高亮或单选选中态，悬停仅改变文字与图标颜色；需要单选切换态时改用 `USegment`。
> - `direction="vertical"` 下仅展示图标、不渲染 `label`（未传 `tip` 时自动拿 `label` 作为 Tooltip 与 `aria-label`），且不启用 `magnify` 放大动效。
> - `UToolbar` 是数据驱动组件（传 `items` 数组，支持 `#item` 插槽），没有 `<u-toolbar-item>` 子组件，也不读取默认插槽；没有 `item.onClick`、`magnifyScale`、`tipDirection`、整组 `disabled` prop 或模板 ref 暴露属性，点击事件统一通过 `@click` 监听。
> - `UToolbar` 独立实现按钮与胶囊样式，不复用 `UButton` 类名与样式；需要语义色/加载态按钮时使用 `UButton`。
> - 毛玻璃质感没有组件级 prop 开关，统一由 `@veltra/styles/theme` 的 `loadTheme(theme, { glass })` 控制（默认开启）；且当工具栏处于不支持 `backdrop-filter` / `prefers-reduced-transparency: reduce` 环境时自动回退为纯底色。

## 常见问题

### 开启 `magnify` 后鼠标移动没有放大效果

按以下三点排查：`direction` 是否为 `'vertical'`（纵向固定关闭放大）；系统或浏览器是否开启了减弱动画偏好（`prefers-reduced-motion: reduce` 下样式与脚本均关闭放大）；单个按钮项自身是否设置了 `disabled: true`（禁用项缩放固定为 `1`）。

```vue
<script setup lang="ts">
import { UToolbar, type ToolbarEntry } from '@veltra/desktop'
import { House, Setting } from '@veltra/icons/normal'

const items: ToolbarEntry[] = [
  { key: 'home', icon: House, tip: '首页' },
  { key: 'setting', icon: Setting, tip: '设置', disabled: false }
]
</script>

<template>
  <u-toolbar :items="items" direction="horizontal" magnify />
</template>
```

### 工具栏没有毛玻璃或背景透明无样式

原因：未调用 `loadTheme()` 注入 `--u-*` token，或调用 `loadTheme` 时传入了 `{ glass: false }`。修复：在入口引入 normalize 并开启毛玻璃主题：

```ts
import '@veltra/styles/normalize'
import { lightTheme, loadTheme } from '@veltra/styles/theme'

loadTheme(lightTheme, { glass: true })
```
