---
title: UEmpty 空状态
description: 从 @veltra/desktop 导入 UEmpty 空状态组件，用内置图标与文案（默认「暂无数据」）为空列表、空搜索结果提供占位提示，默认撑满父容器并水平垂直居中，仅 size、text 两个属性，无插槽与事件。
aliases: [UEmpty, Empty, 空状态, 暂无数据, Empty 占位]
keywords:
  [
    EmptyProps,
    size,
    text,
    暂无数据,
    空列表占位,
    无数据提示,
    列表为空,
    搜索无结果,
    占位图标,
    图标尺寸,
    条件渲染,
    水平垂直居中
  ]
---

# UEmpty 空状态

`@veltra/desktop` 导出组件 `UEmpty`：渲染内置 `Empty` 图标（`@veltra/icons/normal`）加一行辅助色文案，默认撑满父容器并水平垂直居中，用于空列表、空搜索结果等无数据场景的占位提示。只有 `size` 与 `text` 两个属性，没有插槽、事件与暴露方法。

## 快速上手

```vue
<script setup lang="ts">
import { UEmpty } from '@veltra/desktop'
</script>

<template>
  <!-- 图标默认 48px，文案默认「暂无数据」，无需外层居中包装 -->
  <div style="height: 200px">
    <UEmpty />
  </div>
</template>
```

`UEmpty` 根节点为块级 `div.u-empty`（`display: flex; flex-direction: column; align-items: center; justify-content: center; width: 100%; height: 100%`）：父容器有明确高度时自动水平垂直居中，父容器高度自适应时自动水平居中。应用入口必须调用 `@veltra/styles/theme` 的 `loadTheme()`，否则辅助色 token 为空。

## API 签名

```ts
/** 空状态组件属性 */
export interface EmptyProps {
  /** 图标大小，单位 px。默认 48 */
  size?: number
  /** 空文案。默认 '暂无数据' */
  text?: string
}

/** 空状态组件事件（空） */
export interface EmptyEmits {}
```

组件内部等价于 `<UIcon :size="size"><Empty /></UIcon>` 加一行文字；图标不可替换，文字只能整体替换、不支持插槽。

## 参数说明

| 参数   | 类型     | 默认         | 必填 | 约束                                            |
| ------ | -------- | ------------ | :--: | ----------------------------------------------- |
| `size` | `number` | `48`         |  否  | 单位 px，只作用于图标；文字大小不随 `size` 变化 |
| `text` | `string` | `'暂无数据'` |  否  | 纯文本，不支持 HTML 与插槽                      |

无事件、无暴露方法（`EmptyEmits` / `EmptyExposed` 均为空类型）。

## 典型示例

### 空列表条件渲染

```vue
<script setup lang="ts">
import { UEmpty } from '@veltra/desktop'
import { ref } from 'vue'

const list = ref<string[]>([])
</script>

<template>
  <div v-if="list.length">
    <p v-for="item in list" :key="item">{{ item }}</p>
  </div>
  <!-- 列表为空时直接渲染，自动在容器内水平居中 -->
  <UEmpty v-else text="暂无列表数据" />
</template>
```

### 定高容器水平垂直居中与自定义图标尺寸

```vue
<script setup lang="ts">
import { UEmpty } from '@veltra/desktop'
</script>

<template>
  <!-- 父容器有明确高度时自动水平垂直居中，无需外层 flex 布局 -->
  <div style="height: 200px; border: 1px dashed var(--u-border-color)">
    <UEmpty text="搜索无结果" :size="64" />
  </div>
</template>
```

### 空状态搭配引导按钮

```vue
<script setup lang="ts">
import { UButton, UEmpty } from '@veltra/desktop'

function handleCreate() {
  // 跳转到下单或新建流程
}
</script>

<template>
  <!-- 外层未固定高度时 UEmpty 高度随内容收缩，下方可继续排按钮 -->
  <div style="display: flex; flex-direction: column; align-items: center; gap: 12px">
    <UEmpty text="还没有订单" />
    <UButton type="primary" @click="handleCreate">去下单</UButton>
  </div>
</template>
```

## 注意事项

> [!WARNING]
>
> - `UEmpty` 默认即为块级 `flex` 居中容器（`width: 100%; height: 100%`），不再提供 `block` 属性（旧版 `block` 已移除，禁止再传）。在定高容器内若有同级兄弟元素（如按钮），把兄弟元素放在外层 flex 容器或改为不设固定高度，避免 `height: 100%` 挤压同级元素。
> - 图标是内置的 `Empty`，不可通过 props / 插槽替换；需要自定义图标时自行组合 `UIcon` 与文案，不要复用本组件。
> - `text` 只支持纯文本；需要富文本或操作按钮时在 `UEmpty` 外自行组合元素。
> - 需要主题 token：入口必须调用 `@veltra/styles/theme` 的 `loadTheme()`，否则图标与文字无颜色（辅助色 token）。
