---
title: useFormFields / useFormItem / useNodeInterceptor 表单核心组合式函数
description: 从 @veltra/compositions 导出的表单核心组合式函数：useFormFields 管理字段注册、校验与快照 reset；useFormItem 管理单表单项注册、异步校验、深监听与上下文透传；useNodeInterceptor 拦截插槽控件；forkUnmountedVNode 派生未挂载副本。
aliases: [use-form, useFormFields, useFormItem, useNodeInterceptor, forkUnmountedVNode, 表单字段管理]
keywords:
  [
    useFormFields,
    useFormItem,
    useNodeInterceptor,
    forkUnmountedVNode,
    SlotRenderItem,
    UseFormFieldsProps,
    UseFormItemOptions,
    registerField,
    unregisterField,
    clearValidate,
    reset,
    getBaselineModel,
    表单快照,
    字段注册,
    节点拦截
  ]
---

# useFormFields / useFormItem / useNodeInterceptor 表单核心组合式函数

`@veltra/compositions` 导出表单容器与表单项共用的核心组合式函数：`useFormFields` 维护字段注册表、校验、初始快照 `reset()` 与基准模型读取；`useFormItem` 封装单表单项的上下文回退与下发、注册/注销、深监听自动校验及控件 `change` 转发；`useNodeInterceptor` 展平默认插槽并提取表单项属性与稳定 `renderKey`；`forkUnmountedVNode` 派生未挂载 VNode 副本供只读变更预览渲染。桌面端与移动端 `UForm` / `UFormItem` 均基于这组组合式函数实现。

## 快速上手

```vue
<script setup lang="ts">
import { useFormFields, useNodeInterceptor } from '@veltra/compositions'
import { provideFormContext } from '@veltra/utils'

const props = defineProps<{ model?: Record<string, any>; initialModel?: Record<string, any> }>()

const {
  validate,
  clearValidate,
  reset,
  registerField,
  unregisterField,
  shouldValidate,
  getBaselineModel
} = useFormFields({ props })

provideFormContext({
  formProps: props,
  registerField,
  unregisterField,
  validateFields: validate,
  shouldValidate,
  handleFieldUpdate: () => {}
})

const { getSlotsNodes } = useNodeInterceptor()

defineExpose({ validate, clearValidate, reset, getBaselineModel, getSlotsNodes })
</script>

<template>
  <form @submit.prevent>
    <template v-for="item of getSlotsNodes()" :key="item.renderKey">
      <component :is="item.node" />
    </template>
  </form>
</template>
```

## API 签名

```ts
import type { FormFieldItem } from '@veltra/utils'
import type { VNode } from 'vue'

export interface UseFormFieldsProps {
  /** 表单数据对象（浅监听引用变化刷新初始快照） */
  model?: Record<string, any>
  /** 外部指定的变更对比基准；未传时 getBaselineModel 回退到 model 初始快照 */
  initialModel?: Record<string, any>
}

export interface SlotRenderItem {
  /** 节点是否为 UFormItem */
  isFormItem: boolean
  /** 从裸控件提取并透传给自动生成 UFormItem 的属性集合 */
  formItemProps?: Record<string, any>
  /** 原始 VNode */
  node: VNode
  /** 控件上的 field 路径 */
  field?: string
  /** 控件上显式传入的 modelValue / model-value */
  modelValue?: any
  /** v-for 稳定 key：调用方 :key 优先，否则为组件名 + field + 同名出现次序 */
  renderKey: string | number | symbol
}

export function useFormFields(options: { props: UseFormFieldsProps }): {
  /** 按 field 分组的已注册表单项集合（支持同名 field 多实例） */
  fields: Map<string, Set<FormFieldItem>>
  registerField: (field: string, item: FormFieldItem) => void
  unregisterField: (field: string, item?: FormFieldItem) => void
  validate: (keys?: string[]) => Promise<boolean>
  clearValidate: () => void
  reset: () => void
  shouldValidate: () => boolean
  getBaselineModel: () => Record<string, any> | undefined
}

export interface UseFormItemProps extends FormComponentProps {
  labelWidth?: string | number
  labelPosition?: 'top' | 'left'
}

export interface UseFormItemOptions {
  props: UseFormItemProps
  onControlChange: (...args: any[]) => void
  /** 除 readonly 外需要跳过校验并清错的条件（如桌面端 span=0 隐藏） */
  hidden?: MaybeRefOrGetter<boolean>
}

export function useFormItem(options: UseFormItemOptions): {
  formProps: Partial<FormContextProps> & Record<string, any> | undefined
  size: ComputedRef<ComponentSize>
  disabled: ComputedRef<boolean>
  readonly: ComputedRef<boolean>
  labelPosition: ComputedRef<'top' | 'left'>
  errorTip: ShallowRef<string | undefined>
  ContentSlot: FunctionalComponent
}

export function useNodeInterceptor(): {
  getSlotsNodes: () => SlotRenderItem[] | null
}

/** 派生未挂载的 VNode 副本，清空 el / component / anchor / suspense / ref */
export function forkUnmountedVNode(node: VNode, extra?: Record<string, unknown>): VNode
```

## 参数说明

| 参数                   | 类型                      | 默认 | 必填 | 约束                                                                                                                 |
| ---------------------- | ------------------------- | ---- | :--: | -------------------------------------------------------------------------------------------------------------------- |
| `options.props`        | `UseFormFieldsProps`      | —    |  是  | 须传响应式的组件 `props` 对象（监听 `() => props.model` 的引用变更）                                                 |
| `node`                 | `VNode`                   | —    |  是  | `forkUnmountedVNode` 的源 VNode                                                                                      |
| `extra`                | `Record<string, unknown>` | —    |  否  | 合并到派生副本上的额外 props（如 `{ readonly: true, modelValue }`）                                                  |

`useNodeInterceptor` 从裸控件提取给 `UFormItem` 的属性白名单为：`label`、`labelPosition`、`labelWidth`、`size`、`rules`、`span`、`tips`、`readonly`、`field`，自动兼容驼峰与 kebab-case 模板写法。

## 方法与事件

- `registerField(field, item)` — **同步**。将 `item` 加入 `fields.get(field)` 集合，同一 `field` 允许注册多个实例。
- `unregisterField(field, item?)` — **同步**。传入 `item` 时仅从该 `field` 集合中移除该实例（集合清空后删除键）；不传 `item` 时移除该 `field` 全部实例。
- `validate(keys?)` — **异步**。并行调用目标集合中所有已注册项的 `validate()`，全部返回 `true` 才 resolve `true`；不存在的 `key` 不报错并视为通过。
- `clearValidate()` — **同步**。调用全部已注册项的 `clearValidate?.()`。
- `reset()` — **同步**。在 `shouldValidate()` 返回 `false` 的保护窗口（至 `nextTick`）内，将 `props.model` 恢复为最近一次 `props.model` 引用变更时的深拷贝快照，并调用 `clearValidate()`。恢复时会删除快照外新增的键、原地递归同步普通对象、对 `Date`/数组/嵌套对象深拷贝写回以防污染快照。
- `shouldValidate()` — **同步**。仅在 `reset()` 触发的当次同步修改与微任务 flush 期间返回 `false`，供字段值 `watch` 抑制自动校验（不拦截显式 `validate()` 调用）。
- `getBaselineModel()` — **同步**。优先返回 `props.initialModel`，未传时返回 `model` 初始快照。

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
  const { registerField, validate, reset } = useFormFields({ props: { model } })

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

### 派生只读变更预览节点且不劫持模板 ref

```ts
import { forkUnmountedVNode } from '@veltra/compositions'
import { h } from 'vue'

const sourceVNode = h('input', { value: '当前值' })
const previewVNode = forkUnmountedVNode(sourceVNode, { readonly: true, value: '旧值' })

console.log(previewVNode.ref, previewVNode.props?.readonly) // => null true
```

## 注意事项

> [!WARNING]
>
> - `useFormFields` 内部对 `props.model` 做浅监听（`deep: false`），只有替换 `model` 引用才会刷新 `reset()` 快照；原地 `Object.assign(model, data)` 不会刷新快照。
> - `useNodeInterceptor` 仅展平 `Fragment` 与 `<template>`，不会穿透 `<div>`、卡片容器或自定义子组件。
> - 严禁直接对同一已挂载源 VNode 调 `cloneVNode` 渲染第二份预览（Vue 会拷贝 `el`、`component` 与 `ref` 导致抢占实例）；必须使用 `forkUnmountedVNode`。
