---
title: 'UCard / UCardHeader / UCardCover / UCardContent / UCardAction 卡片'
description: '@veltra/desktop 导出的卡片组件组，页面区块与统计卡片的默认容器。UCard 是带圆角、阴影与内边距的无边框容器，可设置宽度、融合样式与悬停流光；UCardHeader、UCardCover、UCardContent、UCardAction 分别渲染标题区、封面图、正文与操作区，子组件必须写在 UCard 内。'
aliases:
  [
    UCard,
    UCardHeader,
    UCardCover,
    UCardContent,
    UCardAction,
    Card,
    卡片,
    面板,
    panel,
    区块,
    分区,
    容器,
    统计卡片,
    stat card,
    KPI 卡片,
    边框流光,
    border beam
  ]
keywords:
  [
    CardProps,
    CardCoverProps,
    CardActionProps,
    width,
    integrate,
    hoverBeam,
    size,
    src,
    cover,
    alignRight,
    --u-card-padding,
    --u-card-gap,
    --u-card-beam-rgb,
    --u-card-beam-width,
    --u-card-beam-duration,
    卡片,
    封面图,
    操作区,
    融合样式,
    无阴影,
    右对齐,
    内容排版,
    面板,
    区块,
    容器,
    统计卡片,
    数据卡片,
    自适应宽度,
    栅格卡片,
    悬停流光,
    边框流光,
    毛玻璃,
    流光动画
  ]
---

# UCard / UCardHeader / UCardCover / UCardContent / UCardAction 卡片

`@veltra/desktop` 导出卡片组件组：`UCard` 是页面区块的默认容器——自带背景色、圆角、阴影与内边距（无外边框），标题区、正文区、操作区与卡面同色，只靠间距划分结构（不画分隔线、不分底色）；`width` 控制宽度、`size` 控制内边距档位、`integrate` 切换无阴影的融合样式、`hoverBeam` 开启鼠标悬停时沿外缘扫过一圈、随后停在静态高亮描边的流光；`UCardHeader`（标题区）、`UCardCover`（封面图）、`UCardContent`（正文区）、`UCardAction`（操作区）四个子组件按序组合出完整卡片。

需要「白底 + 描边 + 圆角 + 内边距」的分区容器（页面区块、面板、统计卡片、登录框）时用 `UCard`，禁止用裸 `div` 加 `var(--u-*)` 手写等价样式；`UCard` 的底色、描边、圆角、阴影全部取自 `--u-card-*` 与主题 token，深浅色主题切换自动跟随。

## 快速上手

```vue
<script setup lang="ts">
import { UButton, UCard, UCardHeader, UCardContent, UCardAction } from '@veltra/desktop'
</script>

<template>
  <u-card width="360">
    <u-card-header>项目概览</u-card-header>
    <u-card-content>本周完成 12 个任务，剩余 3 个阻塞项。</u-card-content>
    <u-card-action align-right>
      <u-button type="primary" text>取消</u-button>
      <u-button type="primary">确认</u-button>
    </u-card-action>
  </u-card>
</template>
```

视觉初始化前提：应用入口需要 `import '@veltra/styles/normalize'` 并调用 `@veltra/styles/theme` 的 `loadTheme()`，否则 `--u-*` token 为空、卡片无颜色与阴影。

不传 `width` 时卡片宽度由父容器决定（块级元素撑满父级）。把卡片放进 `UGrid`、`ULayout` 或 CSS Grid 单元格时禁止传 `width`，否则卡片固定成该像素值、不再随容器变化。

## API 签名

```ts
/** 组件尺寸 */
export type ComponentSize = 'small' | 'default' | 'large'

export interface ComponentProps {
  /** 组件尺寸 */
  size?: ComponentSize
}

/** 卡片组件属性 */
export interface CardProps extends ComponentProps {
  /** 宽度；经 withUnit 处理，数字与纯数字字符串追加 px，其余字符串原样生效 */
  width?: string | number
  /** 融合样式，卡片不再有阴影 */
  integrate?: boolean
  /** 悬停时沿卡片外缘扫过一圈流光，随后停在静态高亮描边，默认 false */
  hoverBeam?: boolean
}

export interface CardActionProps {
  /** 操作区右对齐 */
  alignRight?: boolean
}

export interface CardCoverProps {
  /** 封面图片地址，必填 */
  src: string
  /** 封面高度；经 withUnit 处理，数字追加 px */
  height?: string | number
}

export interface CardEmits {}

export type CardExposed = {}
```

## 参数说明

### UCard

| 参数        | 类型                              | 默认        | 必填 | 约束                                                                                                                   |
| ----------- | --------------------------------- | ----------- | :--: | ---------------------------------------------------------------------------------------------------------------------- |
| `width`     | `string \| number`                | —           |  否  | `320` / `'320'` 均渲染为 `320px`；`'50%'` 等非纯数字字符串原样生效。未传时宽度由父容器决定，放进栅格或弹性容器时禁止传 |
| `integrate` | `boolean`                         | `false`     |  否  | 去掉阴影，适合嵌入已有底色的容器                                                                                       |
| `hoverBeam` | `boolean`                         | `false`     |  否  | 鼠标悬停时沿卡片外缘圆角淡入、扫过一圈后停在静态高亮描边（不循环）；静止态不启动动画。可与 `integrate` 同时使用        |
| `size`      | `'small' \| 'default' \| 'large'` | `'default'` |  否  | 回退链：自身 `size` > 全局配置 > `'default'`。同时决定内边距、区块间距与字号，见下表                                   |

卡片根节点暴露两个 CSS 变量（由 `size` 档位写入，可在外层覆盖）：

| 变量               | 默认                                                | 说明                                                                                                       |
| ------------------ | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `--u-card-padding` | `var(--u-card-padding-{size}, var(--u-gap-{size}))` | 卡片四边内边距；`UCardCover` 用它做负 margin 通栏，业务侧通栏内容同样用 `calc(-1 * var(--u-card-padding))` |
| `--u-card-gap`     | `var(--u-gap-{size})`                               | 标题区 / 正文区 / 操作区之间的间距；不想要间距就设为 `0`                                                   |

`hoverBeam` 的可覆盖 CSS 变量（在 `UCard` 或其祖先上设置）：

| 变量                     | 默认                         | 说明                                                                                           |
| ------------------------ | ---------------------------- | ---------------------------------------------------------------------------------------------- |
| `--u-card-beam-rgb`      | `var(--u-color-primary-rgb)` | 流光颜色的 RGB 三元组，如 `var(--u-color-warning-rgb)` 或 `255, 99, 71`                        |
| `--u-card-beam-width`    | `1.5px`                      | 边框环宽度；随卡片圆角贴合                                                                     |
| `--u-card-beam-duration` | `1.2s`                       | 扫过一圈的时长（只播一次）；淡入淡出仍使用主题 `--u-transition-normal` / `--u-transition-ease` |

`size` 三档的实际取值（预设主题未声明 `--u-card-padding-*`，内边距走 `--u-gap-*` 回落）：

| `size`      | 卡片内边距 | 区块间距 | 正文字号 | 标题字号与字重 |
| ----------- | ---------- | -------- | -------- | -------------- |
| `'small'`   | 6px        | 6px      | 12px     | 14px / 600     |
| `'default'` | 8px        | 8px      | 14px     | 16px / 600     |
| `'large'`   | 12px       | 12px     | 16px     | 18px / 600     |

内边距与标题字号绑定在同一档位，无法只改其中一个：需要更大内边距时覆盖 `--u-card-padding-default` 这类组件 token，或直接在卡片上改 `--u-card-padding`。

卡片外观默认值（亮色主题实测值，随 `loadTheme()` 的主题变化）：背景色 `var(--u-bg-surface-top)`（毛玻璃关闭时回落 `var(--u-bg-color-top)`）、`backdrop-filter: var(--u-bg-filter)`（嵌套在弹层/卡片内部时背景与滤镜一起回落：背景换成不透明的 `var(--u-bg-color-top)`，`backdrop-filter` 为 `none`）、无外边框、圆角 `var(--u-card-radius)`（亮色主题 12px）、阴影 `var(--u-shadow-sm)`（`0 1px 2px 0 rgba(0, 0, 0, 0.05)`）。内边距挂在根节点，标题区 / 正文区 / 操作区自身不带内边距、不画分隔线、不分底色，区块之间只有 `--u-card-gap` 的间距。

### UCardCover

| 参数     | 类型               | 默认 | 必填 | 约束                                                             |
| -------- | ------------------ | ---- | :--: | ---------------------------------------------------------------- |
| `src`    | `string`           | —    |  是  | 图片地址；为空时不渲染 `<img>`                                   |
| `height` | `string \| number` | —    |  否  | 作用于封面容器；数字追加 `px`。传入后图片加 `is-height-fixed` 类 |

### UCardContent / UCardAction

| 参数                       | 类型      | 默认    | 必填 | 约束                                         |
| -------------------------- | --------- | ------- | :--: | -------------------------------------------- |
| `alignRight`（CardAction） | `boolean` | `false` |  否  | 操作区 `justify-content: flex-end`；默认靠左 |

`UCardContent` 无参数。操作区是 flex 容器，子元素之间用 `var(--u-gap-default)` 分隔。

插槽：五个组件均为默认插槽。事件：无。暴露：`CardExposed` 为空对象。

## 方法与事件

无事件、无暴露方法。四个子组件脱离 `UCard` 单独使用时类名不生效，并在控制台输出警告（原文照抄）：

- `CardHeader组件仅能在Card组件中使用`
- `CardContent组件仅能在Card组件中使用`
- `CardAction组件仅能在Card组件中使用`
- `CardCover组件仅能在Card组件中使用`

## 典型示例

### 带封面的完整卡片

```vue
<script setup lang="ts">
import { UButton, UCard, UCardCover, UCardHeader, UCardContent, UCardAction } from '@veltra/desktop'
</script>

<template>
  <u-card width="360">
    <u-card-cover src="/images/cover.jpg" height="160" />
    <u-card-header>卡片标题</u-card-header>
    <u-card-content>
      <p>卡片正文内容，描述这张卡片的相关信息。</p>
    </u-card-content>
    <u-card-action align-right>
      <u-button type="primary" text>操作一</u-button>
      <u-button type="primary">操作二</u-button>
    </u-card-action>
  </u-card>
</template>
```

### 融合样式与通栏内容

```vue
<script setup lang="ts">
import { UCard, UCardHeader, UCardContent } from '@veltra/desktop'
</script>

<template>
  <!-- integrate：无阴影，嵌进页面已有底色时使用 -->
  <u-card integrate width="400">
    <u-card-header>无阴影卡片</u-card-header>
    <u-card-content>
      <p>当 integrate 为 true 时，卡片没有阴影。</p>
    </u-card-content>
  </u-card>

  <!-- 通栏内容：用 --u-card-padding 的负 margin 撑出去 -->
  <u-card width="400">
    <u-card-content style="margin-inline: calc(-1 * var(--u-card-padding))">
      <img src="/images/banner.jpg" alt="封面" style="display: block; width: 100%" />
    </u-card-content>
    <u-card-header>自定义封面布局</u-card-header>
    <u-card-content>
      <p>负 margin 抵消根节点内边距，内容就能贴到卡片边缘。</p>
    </u-card-content>
  </u-card>
</template>
```

### 悬停流光与自定义色调

```vue
<script setup lang="ts">
import { UCard, UCardHeader, UCardContent } from '@veltra/desktop'
</script>

<template>
  <!-- 默认取当前主题主色，沿卡片圆角外缘扫一圈后停在静态高亮描边 -->
  <u-card hover-beam width="360">
    <u-card-header>悬停查看流光</u-card-header>
    <u-card-content>移出后淡出，不遮挡卡面内容。</u-card-content>
  </u-card>

  <!-- 在卡片或祖先上覆盖组件变量：色调 / 线宽 / 扫光时长 -->
  <u-card
    hover-beam
    width="360"
    style="
      --u-card-beam-rgb: var(--u-color-warning-rgb);
      --u-card-beam-width: 2px;
      --u-card-beam-duration: 1.6s;
    "
  >
    <u-card-header>自定义流光</u-card-header>
    <u-card-content>毛玻璃与半透明表面下仍然只描边、不盖住卡面。</u-card-content>
  </u-card>
</template>
```

### 页面区块与统计卡片（UGrid 自适应）

```vue
<script setup lang="ts">
import { UCard, UCardContent, UCardHeader, UGrid, UGridItem, UText } from '@veltra/desktop'

const stats = [
  { label: '用户总数', value: '1,286', hint: '含停用账号' },
  { label: '启用账号', value: '1,203', hint: '占比 94%' },
  { label: '角色数量', value: '12', hint: '含超级管理员' }
]
</script>

<template>
  <!-- 容器 < 960px 两列、>= 960px 四列；卡片不传 width，宽度随单元格变化 -->
  <u-grid :cols="{ xs: 1, sm: 2, lg: 4 }" :gap="12">
    <u-grid-item v-for="stat in stats" :key="stat.label">
      <u-card size="large">
        <u-card-content>
          <u-text as="additional" :font-size="13">{{ stat.label }}</u-text>
          <p style="margin: 4px 0 0; font-size: 26px; font-weight: 600">{{ stat.value }}</p>
          <u-text as="additional">{{ stat.hint }}</u-text>
        </u-card-content>
      </u-card>
    </u-grid-item>

    <!-- 带标题的页面区块：标题走 UCardHeader，正文走 UCardContent -->
    <u-grid-item span="full">
      <u-card>
        <u-card-header>最近操作</u-card-header>
        <u-card-content>
          <p>表格、列表等区块内容放在这里。</p>
        </u-card-content>
      </u-card>
    </u-grid-item>
  </u-grid>
</template>
```

## 注意事项

> [!WARNING]
>
> - 子组件导出名是 `UCardHeader` / `UCardCover` / `UCardContent` / `UCardAction`；没有 `UCardBody`，正文区是 `UCardContent`。
> - 页面区块、面板、统计卡片、登录框这类「白底 + 圆角 + 阴影 + 内边距」的容器一律用 `UCard`，禁止自己写 `div` + `background: var(--u-bg-color-top)` + `border-radius` 手搓等价样式：手写版本会漏掉 `loadTheme()` 的深浅色跟随，且各页面样式重复。
> - 卡片放进 `UGrid` / `ULayout` / CSS Grid 单元格时不传 `width`，否则固定成该像素值、失去自适应。
> - 卡片有 `overflow: hidden`：超出圆角的内容会被裁切，下拉、气泡等浮层不要挂在卡片内部（会被裁掉），改挂到 `UCard` 外层或使用函数式浮层。
> - 子组件必须写在 `UCard` 直接内容里；脱离后仅得到无样式 `div` 并触发控制台警告。
> - `UCardCover.src` 必填；它内部渲染 `<img draggable="false" alt="封面">`，图片不可拖拽是组件行为；封面容器用负 margin 抵消根节点内边距，天然通栏。
> - 需要通栏的其它内容用 `margin-inline: calc(-1 * var(--u-card-padding))` 撑出去，不要给区块写死内边距。
> - 本库是 `integrate` 表达融合（无阴影）形态，不是 Element Plus 的 `shadow="never"` 属性。
> - 标题区 / 正文区 / 操作区不带内边距、不画分隔线、不分底色，区块之间只有 `--u-card-gap` 的间距；需要分隔线就在区块里放 `UDivider`，需要浅色标题底就自己加背景。
> - `hoverBeam` 的流光由单个 `::before` 伪元素 + `mask` 镂空绘制，只有边框细环、没有中心盖板，因此毛玻璃与半透明表面下不会遮住卡面；`pointer-events: none` 不拦截卡片内点击。
> - `hoverBeam` 静止态 `opacity: 0` 且不挂 `animation`；只有 `:hover::before` 才淡入并扫一圈（`u-border-beam` 只播一次），扫完收拢成静态高亮描边，移出后淡出。`prefers-reduced-motion: reduce` 下不扫光，悬停时只保留静态高亮描边。
> - `--u-card-beam-rgb` 接收 RGB 三元组而非颜色值；写 `var(--u-color-warning-rgb)` 或 `255, 99, 71`，不要写 `#ff6347`。
