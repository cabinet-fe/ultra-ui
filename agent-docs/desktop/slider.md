---
title: 'USlider 滑块'
description: '胶囊滑块控件，支持单值、范围选择、圆点刻度、浮点步长、垂直模式和 UForm 字段绑定。单值滑块默认按进度填色，设置步长后按档位给整条滑轨上色，最低档默认使用中性底色。'
aliases: [slider, Slider, 滑块, 拖动条, 范围滑块, 滑动条]
keywords:
  - modelValue
  - min
  - max
  - step
  - range
  - vertical
  - valueText
  - trackBackgrounds
  - background
  - update:modelValue
  - field
  - rules
  - 档位背景
  - 胶囊滑块
  - 拖动
  - 范围选择
  - 步长
  - 刻度
  - 垂直滑块
  - 表单数值
---

# USlider 滑块

`@veltra/desktop` 导出 `USlider`。拖动滑块或点击滑轨选取数值；`range` 为 `true` 时渲染双滑块、绑定值是区间 `[number, number]`。需要精确输入数值时用 `UNumberInput`，需要连续/区间取值时用 `USlider`。

## 快速上手

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { USlider } from '@veltra/desktop'

const volume = ref(20)
</script>

<template>
  <!-- 默认区间 0~100 -->
  <u-slider v-model="volume" />
  <!-- 初始时左侧 20% 显示主题色，右侧 80% 保留中性底色 -->
</template>
```

## API 签名

```ts
import type { DeconstructValue, FormComponentProps } from '@veltra/utils'

/** 滑块组件属性；泛型 T 由 modelValue 推导：单值 number，范围 [number, number] */
export interface SliderProps<T extends number | [number, number]> extends FormComponentProps {
  /** 绑定值。range 为 true 时必须是二元组 [number, number]，产出值始终升序 */
  modelValue?: T
  /** 最小值。默认 0 */
  min?: number
  /** 最大值。默认 100 */
  max?: number
  /** 步长；设置后滑块按步长吸附，滑轨内显示圆点刻度 */
  step?: number
  /** 按实际数值指定滑轨的 CSS background，默认 undefined，仅对可交互的单值滑块生效 */
  trackBackgrounds?: Record<number, string>
  /** 是否是范围滑块。默认 false；true 时渲染两个滑块并高亮选中区间 */
  range?: boolean
  /** 是否垂直模式。默认 false；true 时必须给组件设置高度 */
  vertical?: boolean
  /** 无障碍取值描述（aria-valuetext），适用于档位映射文案等场景 */
  valueText?: string | ((value: number) => string)
}

/** 滑块组件定义的事件 */
export interface SliderEmits<T extends number | [number, number]> {
  (e: 'update:modelValue', value: T): void
}

/** 滑块组件暴露的属性和方法(组件内部使用) */
export interface _SliderExposed {}

/** 滑块组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type SliderExposed = DeconstructValue<_SliderExposed>
```

## 参数说明

| 参数                            | 类型                                                       | 默认        | 必填 | 约束                                                                              |
| ------------------------------- | ---------------------------------------------------------- | ----------- | :--: | --------------------------------------------------------------------------------- |
| `modelValue`                    | `number \| [number, number]`                               | —           |  否  | `range` 为 `true` 时必须是二元组，且产出值升序排列；未设置时滑块停在 `min` 端     |
| `min`                           | `number`                                                   | `0`         |  否  | 区间下界                                                                          |
| `max`                           | `number`                                                   | `100`       |  否  | 区间上界                                                                          |
| `step`                          | `number`                                                   | —           |  否  | 设置后取值按步长吸附并保留对应小数精度，同时显示刻度；不设置则按整数取整          |
| `trackBackgrounds`              | `Record<number, string>`                                   | `undefined` |  否  | 键为实际数值，支持非零起点和小数。值为 CSS `background`，可用纯色或渐变           |
| `range`                         | `boolean`                                                  | `false`     |  否  | `true` 时双滑块；此模式下点击滑轨无效，仅能拖动滑块                               |
| `vertical`                      | `boolean`                                                  | `false`     |  否  | `true` 时垂直渲染，必须给组件设置高度（如 `style="height: 300px"`），否则无法取值 |
| `valueText`                     | `string \| ((value: number) => string)`                    | —           |  否  | 映射为滑块 `aria-valuetext`，便于档位选择器等场景读出文本标签                     |
| **继承自 `FormComponentProps`** |                                                            |             |      |                                                                                   |
| `size`                          | `ComponentSize`                                            | `'default'` |  否  | `'small'` \| `'default'` \| `'large'`；未设置时继承 `<u-form>` 的 `size`          |
| `label`                         | `string`                                                   | —           |  否  | 表单标签文字；仅在 `UForm` / `UFormItem` 内生效                                   |
| `field`                         | `string`                                                   | —           |  否  | `UForm` 字段名；在 `UForm` 内必须用 `field` 绑定，禁止再写 `v-model`              |
| `tips`                          | `string`                                                   | —           |  否  | 表单内提示文字；仅在 `UForm` / `UFormItem` 内生效                                 |
| `span`                          | `number \| 'full' \| { default, xs?, sm?, md?, lg?, xl? }` | —           |  否  | 表单中所占列数；`'full'` 占满一行，响应式对象的 `default` 必填                    |
| `disabled`                      | `boolean`                                                  | `false`     |  否  | 禁用：滑块不可拖动、滑轨不可点击；未设置时继承 `<u-form>` 的 `disabled`           |
| `readonly`                      | `boolean`                                                  | `false`     |  否  | 只读：整个滑块渲染为 `modelValue` 的文本                                          |
| `rules`                         | `ValidateRule`                                             | —           |  否  | 校验规则；仅在 `UForm` 内生效                                                     |

### 滑轨背景

- 单值模式未设置正数 `step` 时，从 `min` 到当前值的部分使用主题主色，其余部分保留中性底色。横向从左向右填充，竖向从下向上填充。
- 单值模式设置正数 `step` 后，整条滑轨按档位换色。最低档默认使用中性底色，其余档位默认使用主题主色。
- 自定义背景优先取 `trackBackgrounds[value]`，未命中时取 `--u-slider-track-bg`。非步进模式只给进度段上色，步进模式给整条滑轨上色。
- 可选作用域插槽 `#background="{ value }"` 接收当前数值 `{ value: number }`。装饰层位于底色上方、刻度和手柄下方，按胶囊轮廓裁剪，不拦截指针事件。
- `range`、`disabled` 或 `readonly` 为 `true` 时，组件忽略 `trackBackgrounds`，不渲染 `#background`。

## 方法与事件

| 事件                | payload    | 触发时机                                                                                                                                      |
| ------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `update:modelValue` | `value: T` | 拖动滑块或点击滑轨导致取值变化后（拖动过程中持续触发）；单值模式 payload 为 `number`，范围模式为升序 `[number, number]`，值与当前相同时不触发 |

组件只有 `update:modelValue`，没有 `change` 事件。组件未 `defineExpose` 任何方法。

## 典型示例

### 按实际数值设置档位背景，在最高档叠加高光

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { USlider } from '@veltra/desktop'

const level = ref(1)

// 最低档 1 未配置，滑轨沿用中性底色
const backgrounds = {
  1.5: 'var(--u-color-success)',
  2: 'linear-gradient(90deg, var(--u-color-success), var(--u-color-primary))'
}
</script>

<template>
  <u-slider v-model="level" :min="1" :max="2" :step="0.5" :track-backgrounds="backgrounds">
    <template #background="{ value }">
      <div v-if="value === 2" class="highlight" />
    </template>
  </u-slider>
  <span>当前档位 {{ level }}</span>
</template>

<style scoped>
.highlight {
  height: 100%;
  background: radial-gradient(ellipse at 65% 0, var(--u-color-on-primary), transparent 45%);
  opacity: 0.4;
}
</style>
```

### 范围选择与垂直模式

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { USlider } from '@veltra/desktop'

const span = ref<[number, number]>([20, 80])
const height = ref(150)
</script>

<template>
  <!-- 范围模式：两个滑块，点击滑轨无效，值始终升序 -->
  <u-slider v-model="span" range />
  <!-- => 拖动后 span 形如 [30, 70]；拖到交叉点也会排序为 [小, 大] -->

  <!-- 垂直模式：必须给高度，否则无法取值 -->
  <u-slider v-model="height" vertical style="height: 300px" />
</template>
```

### 在 UForm 内用 field 绑定

```vue
<script setup lang="ts">
import { reactive } from 'vue'
import { UForm, USlider } from '@veltra/desktop'

const formData = reactive({ opacity: 80 })
</script>

<template>
  <!-- 有 field 就不要再写 v-model；值写入 formData.opacity -->
  <u-form :model="formData">
    <u-slider label="不透明度" field="opacity" :min="0" :max="100" :rules="{ required: true }" />
  </u-form>
</template>
```

## 注意事项

> [!WARNING]
>
> - `range` 为 `true` 时 `modelValue` 必须是 `[number, number]` 二元组；把单个 `number` 绑给范围滑块取值不正确。反向同理：单值模式禁止绑定数组。
> - 范围模式的产出值始终按升序排列；两个滑块拖到交叉点时组件会自动排序。
> - 范围模式下点击滑轨无效，仅能拖动滑块；单值模式点击滑轨直接跳到点击位置（按 `step` 吸附）。
> - 本库没有 `change` 事件，监听取值变化用 `@update:model-value`。
> - `vertical` 为 `true` 时必须给组件设置高度；未设置高度时组件无法产出值。
> - 设置 `step` 后按步长与小数精度吸附；未设置 `step` 时产出整数（`Math.round`）。
> - 支持键盘无障碍交互：`role="slider"` + `ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown`/`PageUp`/`PageDown`/`Home`/`End`。
> - 交互基于 PointerEvent（支持鼠标、触控与按住轨道直接拖动），位置按百分比计算，无 `ResizeObserver` 首帧延迟。
> - `readonly` 时整个滑块渲染为 `modelValue` 文本；在 `UForm` 内必须用 `field` 绑定字段，有 `field` 时禁止再写 `v-model`。
> - 单值滑块默认仅高亮已选部分。设置正数 `step` 后，配置 `trackBackgrounds[min]` 可覆盖最低档的中性底色。手柄和刻度分别使用 `--u-slider-thumb-bg` 和 `--u-slider-tick-color` 定制配色。
> - 组件颜色来自 `--u-*` token：应用入口必须 `import '@veltra/styles/normalize'` 并调用 `@veltra/styles/theme` 的 `loadTheme()`，否则组件无颜色。

## 常见问题

### 垂直滑块拖不动或取不到值

原因：`vertical` 为 `true` 但组件高度为 0 或未设置。修复：给组件明确高度：

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { USlider } from '@veltra/desktop'

const value = ref(50)
</script>

<template>
  <u-slider v-model="value" vertical style="height: 300px" />
</template>
```

### 拖动后 `modelValue` 变成整数，丢失小数

原因：未设置 `step` 时取值内部按 `Math.round` 取整。修复：显式设置小数 `step`（例如 `:step="0.1"`）：

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { USlider } from '@veltra/desktop'

const ratio = ref(0.5)
</script>

<template>
  <u-slider v-model="ratio" :min="0" :max="1" :step="0.1" />
</template>
```
