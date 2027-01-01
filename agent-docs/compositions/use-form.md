---
title: useFormFields / useFormItem / useFormControl 表单核心组合式函数
description: '从 @veltra/compositions 导出的表单核心组合式函数：useFormFields 管理字段注册、校验与快照 reset；useFormItem 管理表单项注册、异步校验与上下文下发；useFormControl 让表单控件按 field 主动接入表单、生成表单项与变更前预览。'
aliases: [use-form, useFormFields, useFormItem, useFormControl, useNodeInterceptor, forkUnmountedVNode, 表单字段管理, 表单控件接入]
keywords:
  [
    useFormFields,
    useFormItem,
    useFormControl,
    UseFormFieldsProps,
    UseFormItemOptions,
    FormControl,
    registerField,
    unregisterField,
    handleFieldUpdate,
    validation,
    clearValidate,
    reset,
    getBaselineModel,
    showModified,
    表单快照,
    字段注册,
    表单控件
  ]
---

# useFormFields / useFormItem / useFormControl 表单核心组合式函数

`@veltra/compositions` 导出表单容器、表单项与表单控件共用的核心组合式函数：`useFormFields` 维护字段注册表、校验、初始快照 `reset()` 与基准模型读取；`useFormItem` 封装单表单项的上下文回退与下发、注册/注销、深监听自动校验及控件 `change` 转发；`useFormControl` 让控件按 `field` 主动读写表单 `model`、按需渲染表单项布局并生成 `showModified` 预览。桌面端与移动端 `UForm` / `UFormItem` 及全部表单控件均基于这组组合式函数实现。

## 快速上手

自定义表单控件在 `UForm` 内接收 `field` 时，用 `useFormControl` 接入表单；独立使用时继续使用 `v-model`：

```vue
<script setup lang="ts">
import { useFormControl } from '@veltra/compositions'
import type { FormComponentProps } from '@veltra/utils'

const props = defineProps<FormComponentProps & { modelValue?: string }>()
const localModel = defineModel<string>()

const { model, FormControl } = useFormControl(props, localModel)
</script>

<template>
  <FormControl>
    <input v-model="model" />
    <template #preview="{ value }">{{ value }}</template>
  </FormControl>
</template>
```

在 `UForm` 内写 `<MyInput label="名称" field="name" />` 即可获得 label、校验与 `model.name` 双向绑定；在 `UForm` 外写 `<MyInput v-model="name" />` 保持独立组件行为。

## API 签名

```ts
import type { FormComponentProps, FormFieldItem } from '@veltra/utils'
import type { ComputedRef, FunctionalComponent, Ref } from 'vue'

export interface UseFormFieldsProps {
  /** 表单数据对象（浅监听引用变化刷新初始快照） */
  model?: Record<string, any>
  /** 外部指定的变更对比基准；未传时 getBaselineModel 回退到 model 初始快照 */
  initialModel?: Record<string, any>
}

export function useFormFields(options: {
  props: UseFormFieldsProps
  /** 字段更新通知；同名 field 的多个实例只通知一次 */
  onFieldUpdate?: (field: string, value: any) => void
}): {
  /** 按 field 分组的已注册表单项集合（支持同名 field 多实例） */
  fields: Map<string, Set<FormFieldItem>>
  registerField: (field: string, item: FormFieldItem) => void
  unregisterField: (field: string, item?: FormFieldItem) => void
  handleFieldUpdate: (field: string, value: any, item?: FormFieldItem) => void
  validate: (keys?: string[]) => Promise<boolean>
  clearValidate: () => void
  reset: () => void
  shouldValidate: () => boolean
  getBaselineModel: () => Record<string, any> | undefined
}

export interface UseFormItemOptions {
  props: FormComponentProps
  /** 内部控件 change 的回调；提供后同时阻断内部子控件继续向外转发 change */
  onControlChange?: (...args: any[]) => void
  /** 除 readonly 外需要跳过校验并清错的额外条件（如桌面端 span=0 隐藏） */
  hidden?: MaybeRefOrGetter<boolean>
}

export function useFormItem(options: UseFormItemOptions): {
  formProps: Partial<FormContextProps> & Record<string, any> | undefined
  size: ComputedRef<ComponentSize>
  disabled: ComputedRef<boolean>
  readonly: ComputedRef<boolean>
  labelPosition: ComputedRef<'top' | 'left'>
  errorTip: ShallowRef<string | undefined>
}

type Emit = (...args: any[]) => void

export function useFormControl<T, E extends Emit | undefined = undefined>(
  /** 控件组件 props，须为组件 setup 中的响应式 props 对象 */
  props: FormComponentProps & { modelValue?: T },
  /** defineModel() 返回的本地模型；未传时内部创建 shallowRef */
  localModel?: Ref<T>,
  /** defineEmits() 返回值；提供后 change 事件会同时上报最近的 UFormItem */
  emitEvent?: E
): {
  size: ComputedRef<ComponentSize>
  disabled: ComputedRef<boolean>
  readonly: ComputedRef<boolean>
  /** 表单内且有 field 时按 model[field] 读写，否则使用本地模型 */
  model: Ref<T> | ComputedRef<T>
  /** 按需包裹表单项布局与变更前预览的函数式组件 */
  FormControl: FunctionalComponent
  /** 透传或包装后的 emit；未提供 emitEvent 时为 undefined */
  emit: E
}
```

## 参数说明

| 参数                                | 类型                                          | 默认    | 必填 | 约束                                                                                                                               |
| ----------------------------------- | --------------------------------------------- | ------- | :--: | ---------------------------------------------------------------------------------------------------------------------------------- |
| `options.props`（useFormFields）    | `UseFormFieldsProps`                          | —       |  是  | 须传响应式组件 props 对象（浅监听 `() => props.model` 的引用变更）                                                                  |
| `options.onFieldUpdate`             | `(field: string, value: any) => void`         | —       |  否  | 字段 model 变化通知；同一 `field` 挂载多个表单项时，仅第一个仍挂载项调用                                                             |
| `options.props`（useFormItem）      | `FormComponentProps`                          | —       |  是  | 响应式组件 props；读取 `field` / `rules` / `labelWidth` / `labelPosition` 并参与 `size` / `disabled` / `readonly` 回退              |
| `options.onControlChange`           | `(...args: any[]) => void`                    | —       |  否  | 作为最近表单项的 `change` 监听；组合控件提供后会阻断内部子控件继续冒泡                                                               |
| `options.hidden`                    | `MaybeRefOrGetter<boolean>`                   | —       |  否  | 为真时与 `readonly` 一样跳过校验、清除错误并返回通过                                                                               |
| `props`（useFormControl）           | `FormComponentProps & { modelValue?: T }`     | —       |  是  | 控件组件 props；须包含 `field`、`modelValue`、`disabled`、`readonly` 等声明                                                          |
| `localModel`                        | `Ref<T>`                                      | 内部 ref |  否  | 控件独立使用或未写 `field` 时的本地模型；通常直接传 `defineModel()` 返回值                                                          |
| `emitEvent`                         | `(...args: any[]) => void`                    | —       |  否  | 控件的 `defineEmits()`；提供且存在上层手写 `UFormItem` 时，`change` 事件同步上报给表单项                                           |

`useFormControl` 生成的 `FormControl` 插槽：

- 默认插槽：控件本体内容。
- `#preview="{ value }"`：可选，接收基准旧值，用于 `showModified` 的「变更前」展示；未提供时按空值显示 `FORM_EMPTY_CONTENT`，数组用 `、` 连接，对象输出 `JSON.stringify`，其余输出字符串。
- 仅当存在表单上下文、控件带 `field` 且当前值相对基准已变更时才渲染 `#preview`。

## 方法与事件

- `registerField(field, item)` — **同步**。将 `item` 加入 `fields.get(field)` 集合，同一 `field` 允许注册多个实例。
- `unregisterField(field, item?)` — **同步**。传入 `item` 时仅从该 `field` 集合中移除该实例（集合清空后删除键）；不传 `item` 时移除该 `field` 全部实例。
- `handleFieldUpdate(field, value, item?)` — **同步**。带 `item` 时仅当该 `field` 集合中最先注册的实例调用 `onFieldUpdate`，避免同名 `field` 重复上报。
- `validate(keys?)` — **异步**。并行调用目标集合中所有已注册项的 `validate()`，全部返回 `true` 才 resolve `true`；不存在的 `key` 不报错并视为通过。等待期间若某项启动新一轮校验，会继续追踪新 Promise 的结果；等待期间替换 `props.model` 直接返回 `false`。
- `clearValidate()` — **同步**。调用全部已注册项的 `clearValidate?.()`。
- `reset()` — **同步**。在 `shouldValidate()` 返回 `false` 的保护窗口（至 `nextTick`）内，将 `props.model` 恢复为最近一次 `props.model` 引用变更时的深拷贝快照，并调用 `clearValidate()`。恢复时会删除快照外新增的键、原地递归同步普通对象、对 `Date`/数组/嵌套对象深拷贝写回以防污染快照。
- `shouldValidate()` — **同步**。仅在 `reset()` 触发的当次同步修改与微任务 flush 期间返回 `false`，供字段值 `watch` 抑制自动校验（不拦截显式 `validate()` 调用）。
- `getBaselineModel()` — **同步**。优先返回 `props.initialModel`，未传时返回 `model` 初始快照。
- `model`（useFormControl 返回值）— 表单内且写有 `field`、传有 `model` 时为 `ComputedRef<T>`：读取 `model[field]`（路径值 `undefined` 时回退 `props.modelValue`），写入时只读态拒绝写入，否则按点路径写入 `model` 并 emit `update:modelValue`；不满足条件时使用 `localModel`。
- `emit`（useFormControl 返回值）— 控件仍正常触发自己的 `emitEvent`；位于手写 `UFormItem` 内时复制一份包装函数，在 `change` 时把参数转交给最近表单项的 `onControlChange`；同时在内部阻断子控件的 `change` 通道，组合控件只上报自身 `change`。

## 典型示例

### 管理自定义表单的快照重置与多实例校验

```ts
import { useFormFields } from '@veltra/compositions'
import { effectScope, reactive } from 'vue'

const scope = effectScope()
const model = reactive<Record<string, any>>({
  name: '初始名',
  createdAt: new Date('2026-01-01T00:00:00.000Z')
})

scope.run(() => {
  const { registerField, validate, reset } = useFormFields({
    props: { model },
    onFieldUpdate: (field, value) => console.log(field, value)
  })

  registerField('name', { validate: async () => Boolean(model.name) })

  model.name = ''
  model.extra = '临时键'
  model.createdAt = new Date('2026-12-30T00:00:00.000Z')

  reset()
  console.log(model.name, 'extra' in model, model.createdAt.toISOString())
  // => '初始名' false '2026-01-01T00:00:00.000Z'

  validate().then((ok) => console.log(ok)) // => true
})

scope.stop()
```

### 自定义控件主动接入表单并格式化变更前预览

```vue
<script setup lang="ts">
import { useFormControl } from '@veltra/compositions'
import type { FormComponentProps } from '@veltra/utils'

const props = defineProps<FormComponentProps & { modelValue?: number }>()
const localModel = defineModel<number>()

const emitEvent = defineEmits<{ (e: 'change', value: number): void }>()

const { model, FormControl, emit } = useFormControl(props, localModel, emitEvent)

function handleInput(event: Event) {
  const value = Number((event.target as HTMLInputElement).value)
  model.value = value
  emit('change', value)
}
</script>

<template>
  <FormControl>
    <input type="number" :value="model" @input="handleInput" />
    <template #preview="{ value }">{{ value.toFixed(2) }}</template>
  </FormControl>
</template>
```

### 自定义表单项解析上下文并转发内部 change

```vue
<!-- CustomFormItem.vue -->
<script setup lang="ts">
import { useFormItem } from '@veltra/compositions'
import type { FormComponentProps } from '@veltra/utils'

const props = defineProps<FormComponentProps>()
const emit = defineEmits<{ (e: 'change', ...args: any[]): void }>()

const { size, readonly, errorTip } = useFormItem({
  props,
  onControlChange: (...args) => emit('change', ...args)
})
</script>

<template>
  <div :class="['custom-form-item', `is-${size}`, readonly ? 'is-readonly' : '']">
    <slot />
    <span v-if="!readonly && errorTip" class="error">{{ errorTip }}</span>
  </div>
</template>
```

## 注意事项

> [!WARNING]
>
> - `useFormFields` 内部对 `props.model` 做浅监听（`deep: false`），只有替换 `model` 引用才会刷新 `reset()` 快照；原地 `Object.assign(model, data)` 不会刷新快照。
> - `field` 与 `v-model` 互斥：控件在 `UForm` 内写 `field` 时禁止再写 `v-model`；`useFormControl` 的 `model` setter 会同时写入 `model[field]` 并 emit `update:modelValue`，并用时形成两份状态。
> - `useFormControl` 与 `useFormItem` 只能在组件 `setup` 同步执行期间调用（内部使用 `inject` / `provide` / `getCurrentInstance`）。
> - 旧版 `useNodeInterceptor`、`forkUnmountedVNode`、`SlotRenderItem` 已移除：`UForm` 不再遍历或克隆默认插槽 VNode，改为控件通过 `useFormControl` 主动接入；第三方自定义控件改用 `UFormItem` 绑 `field` + 控件自身 `v-model`。
> - 同名 `field` 可注册多个表单项实例，`validate()` / `clearValidate()` 覆盖该 `field` 下全部已挂载项；卸载时只注销自身。
> - `useFormControl` 的 `FormControl` 仅在存在表单上下文且写有 `field` 时渲染表单项布局；在 `UFormItem` 内不再嵌套第二层表单项。
