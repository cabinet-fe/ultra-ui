---
title: UBadge 徽标（@veltra/mobile 移动端）
description: '@veltra/mobile 导出的移动端徽标组件。支持包裹宿主并在四角叠加角标、inset 内嵌防裁剪、offset 位移微调、overlap 圆形贴合以及省略插槽的行内独立模式，适用于消息数、未读数等场景。'
aliases: [UBadge, Badge, 徽标, 角标, badge count, 移动端徽标]
keywords:
  [
    UBadge,
    BadgeProps,
    BadgePosition,
    BadgeOverlap,
    BadgeOffset,
    value,
    max,
    dot,
    hidden,
    position,
    offset,
    inset,
    overlap,
    徽标,
    角标,
    独立使用,
    防裁剪,
    圆形宿主
  ]
---

# UBadge 徽标（@veltra/mobile 移动端）

`@veltra/mobile` 导出徽标组件 `UBadge`（`packages/mobile/src/index.ts` 具名导出）。默认插槽传宿主内容时，徽标以 `<sup class="um-badge__sup">` 通过纯 CSS 锚定在宿主四角（默认右上角）；省略默认插槽时进入行内独立模式（`is-standalone`），随文档流内联排列。支持 `max`（默认 99）数字截断、`dot` 圆点、`hidden` 显隐、`type` 语义色、`color` 自定义背景色，以及 `position`、`offset`、`inset`、`overlap` 防重叠与防裁剪控制。

## 快速上手

```vue
<script setup lang="ts">
import { UBadge, UButton } from '@veltra/mobile'
import '@veltra/styles/normalize'
import { loadTheme } from '@veltra/styles/theme'
import { ref } from 'vue'
import '@veltra/mobile/components/badge/style'
import '@veltra/mobile/components/button/style'

loadTheme()

const count = ref(5)
</script>

<template>
  <u-badge :value="count">
    <u-button size="small">消息</u-button>
  </u-badge>
</template>
```

徽标显示 `5`，叠在按钮右上角。视觉初始化前提：入口需要 `import '@veltra/styles/normalize'` 并调用 `@veltra/styles/theme` 的 `loadTheme()`，组件样式需按需引入 `@veltra/mobile/components/badge/style`。

## API 签名

```ts
/** 五种语义色 */
export type ColorType = 'primary' | 'info' | 'success' | 'warning' | 'danger'

/** 组件尺寸 */
export type ComponentSize = 'small' | 'default' | 'large'

/** 徽标锚定角落 */
export type BadgePosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'

/** 宿主形状：circular 用于圆形头像/按钮，锚点收进 14% 贴合圆弧 */
export type BadgeOverlap = 'rectangular' | 'circular'

/** 徽标位移微调 [x, y]，数字按 px 处理，字符串透传 CSS 长度 */
export type BadgeOffset = [number | string, number | string]

/** 徽章组件属性（size 继承自 ComponentProps） */
export interface BadgeProps extends ComponentProps {
  /** 组件尺寸，未传时回退全局 useConfig().config.size（兜底 'default'） */
  size?: ComponentSize
  /** 显示值，数字或文本 */
  value?: number | string
  /** 类别（语义色） */
  type?: ColorType
  /** 自定义背景色，任意合法 CSS 颜色值 */
  color?: string
  /** 是否隐藏 Badge，默认 false；为 true 时不渲染 sup 元素 */
  hidden?: boolean
  /** 最大值，value 超过时显示 {{max}}+，默认 99 */
  max?: number
  /** 是否显示小圆点，默认 false；为 true 时不渲染 value 文案 */
  dot?: boolean
  /** 徽标锚定角落，默认 'top-right' */
  position?: BadgePosition
  /** 徽标位移微调 [x, y]（正 x 向右、正 y 向下） */
  offset?: BadgeOffset
  /** 内嵌模式，默认 false；为 true 时收进宿主边角内，不向外探出 */
  inset?: boolean
  /** 宿主形状，默认 'rectangular'；圆形头像/按钮传 'circular' */
  overlap?: BadgeOverlap
}

/** 徽章组件定义的事件（仅类型声明，当前版本源码不会触发） */
export interface BadgeEmits {
  (e: 'update:modelValue', value: string): void
}

/** 徽章暴露的属性和方法：BadgeExposed 为空接口，模板 ref 上取不到任何方法或属性 */
export type BadgeExposed = {}
```

## 参数说明

| 参数       | 类型                                                           | 默认            | 必填 | 约束                                                                                                                                                                                      |
| ---------- | -------------------------------------------------------------- | --------------- | :--: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`    | `number \| string`                                             | —               |  否  | 数字时参与 `max` 截断；字符串原样显示；`dot` 为 true 时不显示                                                                                                                             |
| `type`     | `'primary' \| 'info' \| 'success' \| 'warning' \| 'danger'`    | —               |  否  | 枚举仅这五个值；设置后徽标变为浅底彩字（`rgba(var(--u-color-<type>-rgb), 0.2)` 底 + 类型色文字）；不传时为默认红底白字（`--u-color-danger`）                                              |
| `color`    | `string`                                                       | —               |  否  | 任意 CSS 颜色（如 `#ff6b6b` 或 `var(--u-color-success)`）；以内联 `backgroundColor` 覆盖背景，优先级高于 `type` 的背景，支持响应式更新                                                    |
| `hidden`   | `boolean`                                                      | `false`         |  否  | `true` 时 `v-if` 移除徽标元素，插槽内容正常显示                                                                                                                                           |
| `max`      | `number`                                                       | `99`            |  否  | 仅 `value` 为 `number` 时生效；`value > max` 时显示 `` `${max}+` ``                                                                                                                       |
| `dot`      | `boolean`                                                      | `false`         |  否  | 8×8（`--um-spacing-sm`）圆点；为 true 时徽标内容为空                                                                                                                                      |
| `size`     | `'small' \| 'default' \| 'large'`                              | `'default'`     |  否  | 未传时回退全局 `useConfig().config.size`（兜底 `'default'`）；控制字号与内边距，走 `--um-*` 密度 token：`small` 12px 字 / 20px 高、`default` 14px 字 / 22px 高、`large` 16px 字 / 24px 高 |
| `position` | `'top-right' \| 'top-left' \| 'bottom-right' \| 'bottom-left'` | `'top-right'`   |  否  | 仅包裹默认插槽时生效；切换角标锚定边角及对应 `±50%` 偏移方向                                                                                                                              |
| `offset`   | `[number \| string, number \| string]`                         | —               |  否  | 仅通过 CSS 变量 `--um-badge-ox` / `--um-badge-oy` 叠加偏移；数字转 `px`，`0` 与 `'0'` 归一化为 `'0px'`，正 x 向右、正 y 向下                                                              |
| `inset`    | `boolean`                                                      | `false`         |  否  | `true` 时移除角标半宽高向外探出（`±50%` 归零为 `0%`），角标完全落在宿主边界内，防止被 `overflow: hidden` 裁剪                                                                             |
| `overlap`  | `'rectangular' \| 'circular'`                                  | `'rectangular'` |  否  | `'circular'` 时将四个方向的边缘锚点从 `0%` 收进至 `14%`，贴合圆形头像或圆形按钮边缘                                                                                                       |

插槽：默认插槽放被包裹的内容（按钮、图标、文本）；不传默认插槽时，组件自动进入独立行内模式（`position: static`）。

## 方法与事件

无暴露方法（`BadgeExposed` 为空）。`update:modelValue` 只存在于类型声明 `BadgeEmits`，当前版本源码没有任何 emit 调用，监听它不会收到回调。徽标本身非交互元素，没有点击事件。

## 典型示例

### 数字徽标、语义色与独立行内模式

```vue
<script setup lang="ts">
import { UBadge, UButton } from '@veltra/mobile'
import { ref } from 'vue'
import '@veltra/mobile/components/badge/style'
import '@veltra/mobile/components/button/style'

const unread = ref(120) // => 显示 '99+'（默认 max 99）
const noticed = ref(50)
</script>

<template>
  <u-badge :value="unread">
    <u-button size="small">评论</u-button>
  </u-badge>
  <u-badge :value="noticed" :max="49" type="primary">
    <u-button size="small">消息</u-button>
  </u-badge>
  <!-- 省略默认插槽：独立行内徽标 -->
  <span>未读</span>
  <u-badge :value="8" type="danger" />
</template>
```

### 防裁剪与圆形宿主贴合（inset / offset / overlap）

```vue
<script setup lang="ts">
import { Bell } from '@veltra/icons/normal'
import { UBadge, UButton } from '@veltra/mobile'
import '@veltra/mobile/components/badge/style'
import '@veltra/mobile/components/button/style'
</script>

<template>
  <!-- 处于 overflow: hidden 容器时，inset 将角标收进宿主边角内避免裁剪 -->
  <div style="overflow: hidden">
    <u-badge :value="12" position="top-left" inset>
      <u-button size="small">左上角内嵌</u-button>
    </u-badge>
    <u-badge :value="6" position="bottom-right" :offset="[-6, -6]">
      <u-button size="small">右下角微调</u-button>
    </u-badge>
  </div>

  <!-- 圆形按钮传 overlap="circular" 贴合圆弧 -->
  <u-badge dot type="danger" overlap="circular">
    <u-button size="small" circle :icon="Bell" aria-label="未读消息" />
  </u-badge>
</template>
```

### 动态切换 color 与按未读数显隐

```vue
<script setup lang="ts">
import { UBadge, UButton } from '@veltra/mobile'
import { ref } from 'vue'
import '@veltra/mobile/components/badge/style'
import '@veltra/mobile/components/button/style'

const count = ref(0)
const color = ref('#ff6b6b')
</script>

<template>
  <u-badge :value="count" :hidden="count === 0" :color="color">
    <u-button size="small">待处理</u-button>
  </u-badge>
  <u-button size="small" @click="count = 3">收到 3 条</u-button>
  <u-button size="small" @click="color = 'var(--u-color-success)'">换色</u-button>
</template>
```

## 注意事项

> [!WARNING]
>
> - 不传 `type` 时徽标是红底白字（默认即 danger 色），不是灰色；要灰色调请用 `color` 自定义。
> - `type` 与 `color` 的取舍：`type` 改变整套配色（浅底彩字），`color` 只改背景色且优先级高于 `type`；`color` 已支持响应式更新，无需加 `:key` 重建。
> - 徽标角标锚定完全由纯 CSS `transform: translate(...)` 驱动，不依赖挂载时测量宽度；动态改变 `value` 或 `size` 后仍准确对齐锚点。
> - `max` 只对数字 `value` 生效；`value` 为字符串时原样显示，禁止依赖 `max` 截断文本。
> - `dot` 为 true 时 `value` 不渲染；本组件不支持圆点与数字同时显示。
> - 根元素为 `display: inline-flex; position: relative`；不传默认插槽时根元素与 `sup` 均附加 `is-standalone` 类，`sup` 转为 `position: static` 行内展示。
> - 悬浮角标外圈自带 `1px` 镂空描边（`--u-badge-ring-color`，默认 `--u-bg-color-top`）；当宿主背景不是浅顶层背景时，可在宿主或 `<u-badge>` 上覆盖 `--u-badge-ring-color`。
> - `update:modelValue` 事件当前版本不会触发，禁止在上面挂业务逻辑。
> - 组件样式按需引入 `@veltra/mobile/components/badge/style`，仅 `import { UBadge } from '@veltra/mobile'` 不带入样式。

## 常见问题

### 徽标数字没有变成 `99+`

原因：`max` 截断仅在 `value` 为 `number` 且 `max` 也为 `number` 时生效。检查绑定是否写成了字符串：

```vue
<script setup lang="ts">
import { UBadge, UButton } from '@veltra/mobile'
import '@veltra/mobile/components/badge/style'
import '@veltra/mobile/components/button/style'

const count = 120
</script>

<template>
  <!-- 正确：绑定数字，显示 99+ -->
  <u-badge :value="count"><u-button size="small">消息</u-button></u-badge>
  <!-- 错误：value="120" 是字符串，显示原文 120 -->
</template>
```

### 徽标被父容器 `overflow: hidden` 裁剪或与相邻元素重叠

原因：默认情况下角标会向外探出自身宽高的 `50%`。修复方式按场景三选一：使用 `inset` 完全收进宿主内；使用 `offset` 向内收缩；或省略默认插槽改为行内独立模式：

```vue
<script setup lang="ts">
import { UBadge, UButton } from '@veltra/mobile'
import '@veltra/mobile/components/badge/style'
import '@veltra/mobile/components/button/style'
</script>

<template>
  <div style="overflow: hidden">
    <!-- 方案 1：inset 收进宿主边角内部 -->
    <u-badge :value="9" inset>
      <u-button size="small">收进边角</u-button>
    </u-badge>
    <!-- 方案 2：offset 向左下方收回 -->
    <u-badge :value="9" :offset="[-6, 6]">
      <u-button size="small">坐标微调</u-button>
    </u-badge>
  </div>
  <!-- 方案 3：行内独立模式，完全不遮挡兄弟元素 -->
  <span>通知</span>
  <u-badge :value="9" />
</template>
```
