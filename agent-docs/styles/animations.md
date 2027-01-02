---
title: 动画与过渡 CSS 类参考
description: "'@veltra/styles/animations' 的 u-shine 文字扫光工具类、border-beam 全局 @property 与旋转关键帧，以及 '@veltra/styles/transitions' 的 10 个 Vue Transition 过渡预设（fade、fade-scale、slide、spring、zoom-in 系列）：类名清单、时长参数与按需引入方式。"
aliases:
  [u-shine, 扫光, border-beam, 边框流光, 流光, 过渡动画, transition, Vue Transition, animations]
keywords:
  [
    u-shine,
    --u-shine-duration,
    border-beam,
    border-beam.css,
    u-border-beam,
    --u-beam-angle,
    '@property',
    '@keyframes',
    --u-card-beam-rgb,
    --u-card-beam-width,
    --u-card-beam-duration,
    fade,
    fade-scale,
    fade.css,
    shine.css,
    slide-down,
    slide-up,
    spring,
    zoom-in,
    zoom-in-top,
    prefers-reduced-motion,
    文字扫光,
    边框流光,
    彗星流光,
    弹性缩放,
    淡入淡出,
    弹窗动画,
    按需引入,
    keyframes
  ]
---

# 动画与过渡 CSS 类参考

`@veltra/styles/animations` 与 `@veltra/styles/transitions` 两个子路径都**没有 JS 导出**：入口文件只副作用引入 CSS，可用产物是全局 CSS 类、`@keyframes` 与 Vue 过渡名。animations 提供 `u-shine` 文字扫光类，以及供 SCSS mixin 使用的 `border-beam` 全局 `@property` / `@keyframes`；transitions 提供 5 个文件、10 个过渡名，配合 `<Transition :name>` 使用。

## 快速上手

```ts
// src/main.ts —— 全量引入（两者均无 JS 导出，import 即生效）
import '@veltra/styles/animations'
import '@veltra/styles/transitions'
```

```vue
<!-- 组件里直接使用：扫光类 + Vue 过渡名 -->
<script setup lang="ts">
import { ref } from 'vue'

const visible = ref(true)
</script>

<template>
  <span class="u-shine">加载中…</span>

  <Transition name="fade" mode="out-in">
    <p v-if="visible">内容</p>
  </Transition>
</template>
```

按体积要求可只引单个文件：`import '@veltra/styles/animations/shine.css'`、`import '@veltra/styles/animations/border-beam.css'`、`import '@veltra/styles/transitions/fade.css'`。包 `sideEffects` 已声明这些样式文件，tree-shaking 不会误删。

单个样式一律写 `.css` 后缀：`@veltra/styles` 的 `import` 条件指向 `dist/*.css`，宿主打包器直接处理 CSS，不要求项目安装 `sass`。仓库内部开发时 `sass` / `veltra-dev` 条件把同一个 `.css` 说明符解析回 `src/*.scss` 源。

## API 签名

### 动画工具类（@veltra/styles/animations）

| 类名      | 效果                                                                                                       | 源文件                 |
| --------- | ---------------------------------------------------------------------------------------------------------- | ---------------------- |
| `u-shine` | 文字扫光：`linear-gradient(100deg, …)` 渐变以 `background-clip: text` 扫过文字，`linear infinite` 无限循环 | `animations/shine.css` |

`u-shine` 依赖主题 token `--u-text-color-assist`（两端）与 `--u-text-color-title`（高光带）；keyframes 名为 `u-shine`，背景位置从 `200% 0` 扫到 `-200% 0`。声明 `prefers-reduced-motion: reduce` 时动画停止、背景清除、文字恢复 `currentColor`。

### 边框流光全局依赖（border-beam.css）

`border-beam.css` 没有可见类名，只注册供 `mixins.border-beam` 使用的全局声明：

| 名称             | 内容                                                                                                          | 源文件                       |
| ---------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `--u-beam-angle` | `@property` 注册的角度属性：`syntax: "<angle>"`、`inherits: false`、`initial-value: -90deg`                   | `animations/border-beam.css` |
| `--u-beam-arc`   | `@property` 注册的拖尾弧长系数：`syntax: "<number>"`、`inherits: false`、`initial-value: 0`（0 为收拢成一点） | `animations/border-beam.css` |
| `u-border-beam`  | 单次扫光关键帧：`--u-beam-angle` 从 `-90deg` 到 `270deg`，`--u-beam-arc` 前 55% 保持 `1`、末段收拢到 `0`      | `animations/border-beam.css` |

使用 `@include m.border-beam(...)` 时必须同时引入该文件（`UCard` 的 `hoverBeam` 已自动引入）。动画只在 `:hover::before` 上启动且只播一次，扫完后由静态底环接管，静止态不挂 `animation`；`prefers-reduced-motion: reduce` 下 mixin 会输出 `animation: none`（只剩静态底环）。

### Vue 过渡预设（@veltra/styles/transitions）

过渡名即 `<Transition name>` 的值，与源文件对应：

| 过渡名           | 效果                                                                                               | 时长与曲线                                                                 | 源文件           |
| ---------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------- |
| `fade`           | 淡入淡出（仅 opacity）                                                                             | 0.25s linear                                                               | `fade.css`       |
| `fade-scale`     | 淡入 + 缩放：enter 从 `scale 0.96`、leave 到 `scale 0.98`                                          | enter 200ms、leave 160ms，均为 `cubic-bezier(0.33, 1, 0.68, 1)`            | `fade-scale.css` |
| `slide-down`     | 自上而下滑入（enter-from `translateY(-10px)`）                                                     | enter 0.2s、leave 0.15s，均为 `cubic-bezier(0.33, 1, 0.68, 1)`             | `slide.css`      |
| `slide-up`       | 自下而上升入（enter-from `translateY(10px)`）                                                      | enter 0.2s、leave 0.15s，均为 `cubic-bezier(0.33, 1, 0.68, 1)`             | `slide.css`      |
| `spring`         | 弹性缩放：enter 跑 `spring-in` keyframes（0.9 且透明 → 1.1 → 1 → 1.02 → 1），leave 到 `scale 0.96` | enter 0.5s ease-in-out；leave 0.4s `cubic-bezier(0.64, -0.32, 0.66, 1.06)` | `spring.css`     |
| `zoom-in`        | 中心缩放（`scale 0.9`）                                                                            | enter 0.15s、leave 0.12s，均为 `cubic-bezier(0.33, 1, 0.68, 1)`            | `zoom-in.css`    |
| `zoom-in-left`   | 从左侧锚点横向缩放（`scaleX 0.9`，origin left center）                                             | enter 0.15s、leave 0.12s，均为 `cubic-bezier(0.33, 1, 0.68, 1)`            | `zoom-in.css`    |
| `zoom-in-right`  | 从右侧锚点横向缩放（origin right center）                                                          | enter 0.15s、leave 0.12s，均为 `cubic-bezier(0.33, 1, 0.68, 1)`            | `zoom-in.css`    |
| `zoom-in-top`    | 从顶部锚点纵向缩放（`scaleY 0.9`，origin center top）                                              | enter 0.15s、leave 0.12s，均为 `cubic-bezier(0.33, 1, 0.68, 1)`            | `zoom-in.css`    |
| `zoom-in-bottom` | 从底部锚点纵向缩放（origin center bottom）                                                         | enter 0.15s、leave 0.12s，均为 `cubic-bezier(0.33, 1, 0.68, 1)`            | `zoom-in.css`    |

`UDialog` 的默认过渡就是 `fade-scale`（组件自带引入该文件，业务里再对其他元素使用时需自行引入）。

## 参数说明

| 名称                 | 类型                     | 默认     | 必填 | 说明                                                          |
| -------------------- | ------------------------ | -------- | :--: | ------------------------------------------------------------- |
| `--u-shine-duration` | CSS 自定义属性（时长值） | `2.4s`   |  否  | `u-shine` 的单轮扫光时长；在元素或祖先上覆盖                  |
| `--u-beam-angle`     | `<angle>`（Houdini）     | `-90deg` |  否  | 边框流光的当前角度；由 `u-border-beam` 动画驱动，业务不要手写 |
| `--u-beam-arc`       | `<number>`（Houdini）    | `0`      |  否  | 彗星拖尾弧长系数；由 `u-border-beam` 动画驱动，业务不要手写   |
| `<Transition name>`  | `string`                 | —        |  是  | 只接受上表列出的 10 个过渡名；其他名字无对应 CSS，不产生动画  |

`u-shine`、`border-beam` 与 `spring` 等预设消费的主题 token（`--u-text-color-*`、`--u-transition-*`）来自 `loadTheme()` 注入，前置要求见 `styles/theme.md`。

## 典型示例

### u-shine 文字扫光并覆盖时长

```vue
<!-- src/components/ShineTitle.vue -->
<script setup lang="ts">
const text = '限时活动'
</script>

<template>
  <!-- 在元素上直接覆盖 CSS 变量，改扫光时长 -->
  <h3 class="u-shine" style="--u-shine-duration: 1.2s">{{ text }}</h3>
</template>

<style scoped>
h3 {
  display: inline-block;
  font-size: 24px;
}
</style>
```

系统开启「减少动态效果」时该元素自动退化为静态文字（`currentColor`），无需业务处理。

### border-beam 悬停边框流光

```vue
<!-- src/components/BeamCard.vue -->
<script setup lang="ts">
// mixin 只输出 ::before 样式，@property 与 keyframes 由该全局文件注册
import '@veltra/styles/animations/border-beam.css'
</script>

<template>
  <div class="beam-card">悬停查看边框流光</div>
</template>

<style lang="scss">
@use 'pkg:@veltra/styles/mixins' as m;
@use 'pkg:@veltra/styles/functions' as fn;

.beam-card {
  padding: fn.use-var(gap, large);
  border-radius: fn.use-var(radius, large);
  background: fn.use-var(bg-color, top);

  // 默认主色、1.5px 线宽、1.2s 扫一圈（只播一次）；可传 var(--u-*) 三元组自定义
  @include m.border-beam(var(--u-color-warning-rgb), 2px, 1.6s);
}
</style>
```

系统开启「减少动态效果」时只保留静态高亮描边，不扫光。流光使用 `mask-composite: exclude` 镂空中心，半透明背景与 `backdrop-filter` 下只显示边框环；光头由 `--u-color-on-primary` 提亮，尾迹扫完后收拢到光头，由下层静态底环接管，并用 `drop-shadow` 形成柔和外发光。

### fade-scale 弹窗式出现

```vue
<!-- src/components/ConfirmBox.vue -->
<script setup lang="ts">
import { ref } from 'vue'

import '@veltra/styles/transitions/fade-scale.css'

const visible = ref(false)
</script>

<template>
  <button @click="visible = !visible">切换</button>

  <Transition name="fade-scale">
    <div v-if="visible" class="box">确认执行该操作？</div>
  </Transition>
</template>

<style scoped>
.box {
  padding: 16px;
  border-radius: var(--u-radius-default);
  box-shadow: var(--u-shadow-lg);
}
</style>
```

### slide-down 折叠展开

```vue
<!-- src/components/CollapseArea.vue -->
<script setup lang="ts">
import { ref } from 'vue'

import '@veltra/styles/transitions/slide.css'

const open = ref(false)
</script>

<template>
  <Transition name="slide-down">
    <section v-if="open">被折叠的内容</section>
  </Transition>
</template>
```

`spring` 过渡面向可拖拽元素：enter / leave 全程使用独立变换属性 `scale` / `translate` 而非 `transform`，不与拖拽的内联 `transform` 互相覆盖；leave 结束时 `translate: 0 0 !important` 把元素归位到中心。

## 注意事项

> [!WARNING]
>
> - `@veltra/styles/animations` 与 `@veltra/styles/transitions` 没有 JS 导出（入口 `index.ts` 仅引入 CSS）；禁止 `import { … } from '@veltra/styles/animations'` 这样的具名导入。
> - 引入单个过渡 / 动画文件时一律写 `.css` 后缀（`import '@veltra/styles/transitions/fade.css'`、`import '@veltra/styles/animations/shine.css'`），发布产物据此直接引用 `dist/*.css`，宿主不装 `sass` 也能构建。`.scss` 后缀仅供在 Sass 中用 `@use` 引用源码 partial（`@use 'pkg:@veltra/styles/transitions/fade.scss' as *;`），不作为 JS 侧 `import` 的写法。
> - `u-shine` 的颜色来自主题 token：未调用 `loadTheme` 时 `--u-text-color-*` 为空，扫光退化为不可见渐变。
> - `border-beam.css` 必须与 `mixins.border-beam` 配套：只 `@include` mixin 而不引入该文件时，`--u-beam-angle` / `--u-beam-arc` 无法插值，流光会停在初始状态（只剩静态底环）；只引 CSS 不 include mixin 则没有任何可见效果。
> - `border-beam` mixin 的 `$rgb` 参数是 RGB 三元组（`var(--u-color-primary-rgb)` 或 `255, 99, 71`），不是 `#hex`；`$width` 只影响边框环宽度，中心由 `mask` 镂空，不会遮挡卡面。
> - 过渡名与 CSS 类强绑定（如 `spring-enter-active`），自造名字或改写这些类名都不会有动画；要调时长请在自己的样式里覆盖对应类的 `transition` / `animation`。
> - `fade-scale` 已被 `UDialog` 默认引入并对弹层使用；在同一页面给其他元素用 `fade-scale` 不冲突，但禁止重复全局引入同一文件后依赖加载顺序。
> - `prefers-reduced-motion: reduce` 时，`fade-scale`、`slide-down`、`slide-up`、`zoom-in` 及其四个方向变体、`spring`（v1.15.1 起）只过渡 `opacity`，不再缩放或位移。
