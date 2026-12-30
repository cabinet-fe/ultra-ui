---
title: 'UEmpty 空状态（@veltra/mobile 移动端）'
description: '@veltra/mobile 导出的空状态组件：用内置图标与文案（默认「暂无数据」）为空列表、空搜索结果提供占位提示，默认撑满父容器并水平垂直居中，仅 size 与 text 两个属性，无插槽与事件；图标经 1em 容器随 size 缩放。'
aliases: [UEmpty, Empty, 空状态, 暂无数据, 空列表占位, 移动端空态]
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
    水平垂直居中,
    空态提示
  ]
---

# UEmpty 空状态（@veltra/mobile 移动端）

`@veltra/mobile` 导出组件 `UEmpty`：渲染内置 `Empty` 图标（`@veltra/icons/normal`）加一行辅助色文案，默认撑满父容器并水平垂直居中，用于空列表、空搜索结果等无数据场景的占位提示。只有 `size` 与 `text` 两个属性，没有插槽、事件与暴露方法。

## 快速上手

```vue
<script setup lang="ts">
import { UEmpty } from '@veltra/mobile'
</script>

<template>
  <!-- 图标默认 48px，文案默认「暂无数据」，无需外层居中包装 -->
  <div style="height: 200px">
    <UEmpty />
  </div>
</template>
```

视觉初始化前提：应用入口需要 `import '@veltra/styles/normalize'` 并调用 `@veltra/styles/theme` 的 `loadTheme()`，否则 `--u-*` token 为空、图标与文字无颜色。组件样式随 import 自动加载。

## API 签名

```ts
/** 空状态组件属性 */
export interface EmptyProps {
  /** 图标大小，单位 px。默认 48 */
  size?: number
  /** 空文案。默认 '暂无数据' */
  text?: string
}

/** 空状态组件定义的事件（空） */
export interface EmptyEmits {}
```

组件内部把 `size` 换算成 `font-size`（`size + 'px'`）作用在 1em 图标容器上，图标 SVG 按 1em 缩放；文案用移动端次字号（`--um-font-size-secondary`，14px），不随 `size` 变化。图标不可替换，文字只能整体替换、不支持插槽。

## 参数说明

| 参数   | 类型     | 默认         | 必填 | 约束                                                        |
| ------ | -------- | ------------ | :--: | ----------------------------------------------------------- |
| `size` | `number` | `48`         |  否  | 单位 px，换算为图标容器的 `font-size`；文字不随 `size` 变化 |
| `text` | `string` | `'暂无数据'` |  否  | 纯文本，不支持 HTML 与插槽                                  |

无事件、无暴露方法（`EmptyEmits` / `EmptyExposed` 均为空类型）。

## 典型示例

### 空列表条件渲染

```vue
<script setup lang="ts">
import { UEmpty } from '@veltra/mobile'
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

### 定高容器水平垂直居中与自定义尺寸

```vue
<script setup lang="ts">
import { UEmpty } from '@veltra/mobile'
</script>

<template>
  <!-- 父容器有明确高度时自动水平垂直居中，无需外层 flex 布局 -->
  <div style="height: 220px">
    <UEmpty text="搜索无结果" :size="64" />
  </div>
</template>
```

### 空状态搭配引导按钮

```vue
<script setup lang="ts">
import { UButton, UEmpty } from '@veltra/mobile'

function handleOrder() {
  // 跳转到下单页
}
</script>

<template>
  <!-- 外层未固定高度时 UEmpty 高度随内容收缩，下方可继续排按钮 -->
  <div
    style="display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 32px 0"
  >
    <UEmpty text="还没有订单" />
    <UButton type="primary" @click="handleOrder">去下单</UButton>
  </div>
</template>
```

## 注意事项

> [!WARNING]
>
> - 移动端根节点为块级 `div.um-empty`（`display: flex; flex-direction: column; align-items: center; justify-content: center; width: 100%; height: 100%`）：父容器有明确高度时自动水平垂直居中，父容器高度自适应时自动水平居中，无需外层再包 `text-align: center` 或 flex 居中。定高容器内若还有同级按钮，避免与 `UEmpty` 直接并排在同一固定高度块内导致被 `height: 100%` 挤出。
> - 移动端图标容器是 1em（`size` 换算为 `font-size` 直接缩放 SVG），桌面端经 `UIcon` 组件包裹传 `size`；两端视觉效果一致，但移动端包内 `UEmpty` 不依赖 `UIcon`。
> - 图标是内置的 `Empty`，不可通过 props / 插槽替换；需要自定义图标时自行组合图标组件与文案，不要复用本组件。
> - `text` 只支持纯文本；需要富文本或操作按钮时在 `UEmpty` 外自行组合元素。
> - 移动端按需样式路径是 `@veltra/mobile/components/empty/style`，不是 `@veltra/desktop/components/empty/style`。
> - 需要主题 token：入口必须调用 `@veltra/styles/theme` 的 `loadTheme()`，否则图标与文字无颜色（辅助色 token）。

## 常见问题

### 图标和文字没有水平对齐到组件中心

原因：组件默认使用 `display: flex; flex-direction: column; align-items: center; justify-content: center; width: 100%; height: 100%` 居中，正常情况必然对齐；看到错位时是外部样式覆盖了 `.um-empty` 的 `display`、`flex-direction` 或 `width`。修复：删除针对 `.um-empty` 的外部布局覆盖，直接将 `UEmpty` 放入目标容器即可：

```vue
<script setup lang="ts">
import { UEmpty } from '@veltra/mobile'
</script>

<template>
  <div style="height: 200px">
    <UEmpty text="暂无数据" />
  </div>
</template>
```

### 改了 size 文字大小没有变

行为如此：`size` 只作用于图标（1em 容器的 `font-size`），文案固定用 `--um-font-size-secondary` 次字号。需要更大文字时在组件外自行排版。
