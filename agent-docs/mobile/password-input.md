---
title: 'UPasswordInput 密码输入框（移动端）'
description: '从 `@veltra/mobile` 导出的密码输入框：原生 type="password"，系统密码自动填充与密码管理器可识别填充，自带明文/密文切换按钮（44px 触控热区、有值常显的可选清除）；放进 UForm 时用 `field` 绑定 model 并按 `rules` 校验。'
aliases: [password-input, u-password-input, 移动端密码框, PasswordInput, 密码框, 密码输入]
keywords:
  [
    modelValue,
    'update:modelValue',
    autocomplete,
    current-password,
    new-password,
    clearable,
    field,
    rules,
    placeholder,
    移动端密码框,
    明文切换,
    显隐,
    密码输入,
    密码管理器,
    自动填充,
    只读掩码,
    清空,
    表单校验,
    iOS 缩放
  ]
---

# UPasswordInput 密码输入框（移动端）

`@veltra/mobile` 导出密码输入框 `UPasswordInput`：内部渲染移动端 `UInput`，原生 `<input>` 为 `type="password"`（遮蔽由系统完成），右侧按钮切换明文/密文；`modelValue` 始终是真实密码。API 与 `@veltra/desktop` 的 `UPasswordInput` 同名同默认值，交互形态按触屏适配。放进 `UForm` 时改用 `field` 绑定 model 字段并按 `rules` 校验。

## 快速上手

```vue
<script setup lang="ts">
import { UPasswordInput } from '@veltra/mobile'
import { shallowRef } from 'vue'

const password = shallowRef('')
</script>

<template>
  <UPasswordInput v-model="password" placeholder="请输入密码" />
</template>
```

独立使用走 `v-model`；放进 `<UForm>` 时必须改用 `field`，禁止再写 `v-model`。视觉初始化前提：入口需要 `import '@veltra/styles/normalize'` 并调用 `@veltra/styles/theme` 的 `loadTheme()`。

## API 签名

```ts
export type ComponentSize = 'small' | 'default' | 'large'

export type BreakpointName = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

/** 预设校验规则 */
export type PresetRule = 'email' | 'phone' | 'num' | 'url' | 'idCard'

/** 字段校验规则（rules 属性的类型），与 UInput 文档中的 ValidateRule 是同一结构 */
export interface ValidateRule {
  /** 是否必填；传字符串时作为校验失败提示 */
  required?: boolean | string
  /** 长度；元组第二项为失败提示 */
  length?: number | [number, string]
  /** 最小值；元组第二项为失败提示 */
  min?: number | [number, string]
  /** 最大值；元组第二项为失败提示 */
  max?: number | [number, string]
  /** 最小长度；元组第二项为失败提示 */
  minLen?: number | [number, string]
  /** 最大长度；元组第二项为失败提示 */
  maxLen?: number | [number, string]
  /** 正则匹配；string 为正则源，元组第二项为失败提示 */
  match?: RegExp | [RegExp, string] | string
  /** 预设规则，取值见 PresetRule */
  preset?: PresetRule
  /** 自定义校验；返回非空字符串表示失败且该字符串为提示，返回 Promise 时异步校验 */
  validator?: (value: any, data: Record<string, any>) => Promise<string> | string
}

/** 组件通用属性 */
export interface ComponentProps {
  /** 组件尺寸。默认 'default' */
  size?: ComponentSize
}

/** 表单组件通用属性：label / field / rules / tips / span 仅在 UForm（或 UFormItem）内生效 */
export interface FormComponentProps extends ComponentProps {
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
  /** 表单项字段；有 field 时禁止再写 v-model */
  field?: string
  /** 是否禁用。组件 props > 表单 > 全局配置 > 默认 false */
  disabled?: boolean
  /** 是否只读。组件 props > 表单 > 全局配置 > 默认 false */
  readonly?: boolean
  /** 校验规则 */
  rules?: ValidateRule
}

/** 密码输入组件属性（与 @veltra/desktop UPasswordInput 对齐）：继承 UInput 的 InputProps，但不含 type（原生 type 由组件自管） */
export interface PasswordInputProps extends Omit<InputProps, 'type' | 'autocomplete'> {
  /** 密码值（真实密码，不是掩码字符），配合 v-model 使用 */
  modelValue?: string
  /**
   * 原生 autocomplete
   * @description 默认 'current-password'（登录）；注册 / 改密传 'new-password'；非登录凭据（如密钥）传 'off'，避免密码管理器误填
   */
  autocomplete?: 'current-password' | 'new-password' | 'off'
}

/** 密码输入组件定义的事件 */
export interface PasswordInputEmits {
  (e: 'update:modelValue', value: string): void
  /** 内部输入框原生 change 事件触发，参数为当前密码 */
  (e: 'change', value: string): void
}

/** 组件实例 ref 暴露的成员（经 DeconstructValue 解包后为空对象，ref.value 上无可访问成员） */
export type PasswordInputExposed = Record<string, never>
```

说明：`PasswordInputProps` 继承 `InputProps`（`modelValue` / `placeholder` / `prefix` / `suffix` / `clearable` / `nativeReadonly` / `pattern` 及全部表单属性），但实现只向内部 `UInput` 转发 `placeholder` / `size` / `disabled` / `readonly` / `autocomplete`，见下方参数说明的约束列。

## 参数说明

| 参数                     | 类型                                            | 默认                 | 必填 | 约束                                                                                |
| ------------------------ | ----------------------------------------------- | -------------------- | :--: | ----------------------------------------------------------------------------------- |
| `v-model` / `modelValue` | `string`                                        | `undefined`          |  否  | 始终是真实密码；明文/密文切换只改显示，不改值                                       |
| `autocomplete`           | `'current-password' \| 'new-password' \| 'off'` | `'current-password'` |  否  | 登录页保持默认；注册 / 改密页传 `'new-password'`；API 密钥等非登录凭据传 `'off'`    |
| `placeholder`            | `string`                                        | `'请输入'`           |  否  | 转发给内部 `UInput`                                                                 |
| `clearable`              | `boolean`                                       | `false`              |  否  | 与 `UInput` 不同，这里默认 `false`；开启后有值 + 非禁用时显示清除按钮（常显）       |
| `size`                   | `ComponentSize`                                 | `'default'`          |  否  | 取值 `'small' \| 'default' \| 'large'`；优先级：组件 props > 表单 > 全局配置 > 默认 |
| `disabled`               | `boolean`                                       | `false`              |  否  | 禁用时不可输入且清除按钮隐藏；明文切换按钮仍可点击；优先级同 `size`                 |
| `readonly`               | `boolean`                                       | `false`              |  否  | `true` 时不渲染输入框与显隐按钮，整体输出等长的掩码文本（`●`）                      |
| `field`                  | `string`                                        | —                    |  否  | 表单内生效。绑定 `<UForm :model>` 的字段；有 `field` 禁止再写 `v-model`             |
| `label`                  | `string`                                        | —                    |  否  | 表单内生效。表单标签文字                                                            |
| `rules`                  | `ValidateRule`                                  | —                    |  否  | 表单内生效。结构见 `## API 签名` 的 `ValidateRule`                                  |
| `tips`                   | `string`                                        | —                    |  否  | 表单内生效。表单项提示文案                                                          |
| `span`                   | `number \| 'full' \| 按 BreakpointName 的对象`  | —                    |  否  | 表单内生效。`'full'` 占满一行；对象形态必须含 `default` 键                          |
| `pattern`                | `RegExp`                                        | —                    |  否  | 类型上存在但不会转发给内部 `UInput`，传入不生效                                     |
| `prefix` / `suffix`      | `string`                                        | —                    |  否  | 字符串属性不会转发给内部 `UInput`，传入不生效；前缀用 `#prefix` 插槽                |
| `nativeReadonly`         | `boolean`                                       | `false`              |  否  | 不会转发给内部 `UInput`，传入不生效                                                 |

插槽：

- `#prefix` —— 转发给内部 `UInput` 的前缀插槽，可用。
- `#suffix` —— 被组件占用（清除按钮 + 明文/密文切换按钮），外部传入无效。

## 方法与事件

| 事件                | payload         | 触发时机                                                                           |
| ------------------- | --------------- | ---------------------------------------------------------------------------------- |
| `update:modelValue` | `value: string` | 每次键入后触发；系统自动填充或密码管理器整值填充时同样触发；清空时值置 `''` 并触发 |
| `change`            | `value: string` | 内部输入框失焦或回车触发原生 `change` 时，参数为当前密码                           |

`focus` / `blur` / `clear` 无事件出口，需要响应这些时机时监听 `modelValue`（`watch`）。

明文/密文切换是组件内部状态：初始为密文，点击右侧切换按钮（`View` / `Hide` 图标）后把原生 `<input>` 的 `type` 在 `password` / `text` 之间切换，值不变；无 props 控制、无事件通知。

无暴露成员：`PasswordInputExposed` 解包后为空，组件 `ref` 上无可访问的属性或方法。

## 典型示例

### 独立使用与明文切换

```vue
<script setup lang="ts">
import { UButton, UPasswordInput } from '@veltra/mobile'
import { shallowRef } from 'vue'

const password = shallowRef('abc123')

function submit() {
  // modelValue 始终是真实密码，与当前显示明文还是密文无关
  console.log(password.value.length) // => 6
}
</script>

<template>
  <!-- clearable 默认 false，需显式开启；右侧按钮切换明文/密文，初始密文 -->
  <UPasswordInput v-model="password" placeholder="请输入密码" clearable />
  <UButton type="primary" @click="submit">提交</UButton>
</template>
```

### 在 UForm 中使用（登录表单）

```vue
<script setup lang="ts">
import { UForm, UInput, UPasswordInput } from '@veltra/mobile'
import { reactive } from 'vue'

const form = reactive({ account: '', password: '' })
</script>

<template>
  <!-- 表单内用 field 绑定 model，禁止再写 v-model；label/rules/tips/span 此处才生效 -->
  <!-- 账号框声明 autocomplete="username"、密码框默认 autocomplete="current-password"，系统密码自动填充才会成对填充 -->
  <!-- 注册 / 改密页给密码框改传 autocomplete="new-password"，系统不再回填已保存的旧密码 -->
  <UForm :model="form">
    <UInput
      label="账号"
      field="account"
      autocomplete="username"
      span="full"
      :rules="{ required: true }"
    />
    <UPasswordInput
      label="密码"
      field="password"
      span="full"
      tips="至少 8 位，须含字母和数字"
      placeholder="请输入密码"
      :rules="{
        required: true,
        minLen: [8, '密码至少 8 位'],
        match: [/[a-zA-Z]/, '必须包含字母'],
        validator: (v) => (/\d/.test(v) ? '' : '必须包含数字')
      }"
    />
  </UForm>
</template>
```

### 前缀插槽与状态

```vue
<script setup lang="ts">
import { UPasswordInput } from '@veltra/mobile'
import { shallowRef } from 'vue'

const secret = shallowRef('secret-123')
</script>

<template>
  <!-- prefix 字符串属性不生效，前缀必须用 #prefix 插槽 -->
  <UPasswordInput v-model="secret" clearable>
    <template #prefix>密钥：</template>
  </UPasswordInput>
  <UPasswordInput v-model="secret" disabled placeholder="禁用" />
  <!-- readonly 输出掩码文本，不渲染输入框 -->
  <UPasswordInput v-model="secret" readonly />
</template>
```

## 注意事项

> [!WARNING]
>
> - 内部 `<input>` 是原生 `type="password"`（v1.5.8 起；此前是 `type="text"` + `●` 掩码字符替换，密码管理器无法识别），遮蔽由系统完成，不是字符替换。
> - `modelValue` 始终是真实密码。系统自动填充或密码管理器整值填充时会写入原生 `<input>` 并派发 `input` 事件，`modelValue` 随之更新。
> - `autocomplete` 默认 `'current-password'`（登录场景）。注册 / 改密页必须改传 `'new-password'`；API 密钥等不是登录凭据的敏感值必须传 `'off'`，否则系统会弹出已保存的密码供回填。
> - 要让系统密码自动填充（iCloud 钥匙串、Google 密码管理器）与密码管理器成对填充账号和密码：账号框用 `<UInput autocomplete="username">`，并与 `UPasswordInput` 放进同一个 `UForm`（渲染为原生 `<form>`）。
> - 只读态（自身 `readonly`，或 `UForm` 整表只读）不渲染显隐按钮，值始终按 `●` 掩码输出，不会显示明文。
> - `clearable` 默认 `false`（`UInput` 默认 `true`）；需要清除按钮时显式传 `clearable`，点击只清值，不触发 `clear` 事件。
> - 移动端是清除按钮有值 + 非禁用即常显，桌面端是悬停显示；清除按钮与明文切换按钮均为 44px 级触控热区（最小宽 44px 且撑满输入行高度）。
> - 移动端密度取 `--um-*` token：输入行继承 `UInput` 的 `max(--um-control-height-*, --um-touch-target)` 高度、`--um-control-radius-*` 圆角与 `--um-font-size-main`（16px，防 iOS 聚焦缩放）；嵌入 `UFormItem` 控件区后自动呈行式形态（去边框、透明底、占满控件区）。
> - 类型上声明 `update:modelValue` 与 `change` 两个事件；`focus` / `blur` / `clear` 监听不到，用 `watch` 监听 `modelValue` 代替。
> - `type` 由组件自管，`PasswordInputProps` 已把它从 `InputProps` 中排除；`pattern`、`prefix`、`suffix`（字符串）、`nativeReadonly` 不会转发给内部 `UInput`，传入不生效；前缀用 `#prefix` 插槽，`#suffix` 插槽被显隐按钮占用。
> - 明文/密文状态是内部状态，初始密文，无 props 与事件控制。
> - 在 `UForm` 内必须用 `field` 绑定值，禁止同时写 `v-model`；`label` / `field` / `rules` / `tips` / `span` 仅在表单内生效。
> - 样式随组件 import 自动加载（v2.4.0 起，旧版需 `import '@veltra/mobile/components/password-input/style'`）；独立页面使用前必须初始化主题：`import '@veltra/styles/normalize'`、`import { loadTheme } from '@veltra/styles/theme'` 后调用 `loadTheme()`，否则 `--u-*` token 为空、组件无颜色。

## 常见问题

### 系统密码自动填充 / 密码管理器填不进来

原因：密码自动填充以 `<form>` 为单位识别登录表单——靠原生 `type="password"` 找密码框、靠 `autocomplete="username"` 找账号框。v1.5.8 之前的 `UPasswordInput` 是 `type="text"` + 掩码字符，无法被识别，先升级；账号框漏写 `autocomplete` 或两个输入框不在同一个 `UForm` 内同样填不进来。修复：

```vue
<script setup lang="ts">
import { UForm, UInput, UPasswordInput } from '@veltra/mobile'
import { reactive } from 'vue'

const form = reactive({ account: '', password: '' })
</script>

<template>
  <!-- UForm 渲染为原生 <form>；账号框与密码框必须都在其中 -->
  <UForm :model="form">
    <UInput label="账号" field="account" autocomplete="username" span="full" />
    <UPasswordInput label="密码" field="password" span="full" />
  </UForm>
</template>
```

### 监听不到 `blur` / `focus`

原因：`PasswordInputEmits` 只声明 `update:modelValue` 与 `change`，其余事件没有出口。修复：

```vue
<script setup lang="ts">
import { UPasswordInput } from '@veltra/mobile'
import { shallowRef, watch } from 'vue'

const password = shallowRef('')

// 以值的空/non-empty 变化代替 blur/clear 时机
watch(password, (val) => {
  console.log('当前密码长度:', val.length) // => 当前密码长度: 0
})
</script>

<template>
  <UPasswordInput v-model="password" placeholder="请输入密码" />
</template>
```
