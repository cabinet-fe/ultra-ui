import type { DeconstructValue, FormComponentProps } from '@veltra/utils'
import type { CSSProperties } from 'vue'

import type { TreeProps, TreeNode } from './tree'
export interface MultiTreeSelectProps
  extends
    FormComponentProps,
    Omit<TreeProps, 'selected' | 'checked' | 'selectable' | 'checkable' | 'data'> {
  modelValue?: (string | number)[]

  /**
   * 是否渲染某个节点的复选框，签名与 `UTree` 一致，返回值原样透传给内部树。
   * @description 返回 `false` 的节点不渲染 checkbox，也不会作为勾选值：头部全选总数、
   * 标签回显与 `modelValue` 联动都跳过它；其后代各自判定，不受影响。
   * @default 不传时每个节点都渲染复选框
   */
  showCheckbox?: (item: Record<string, any>, node: TreeNode) => boolean

  /**
   * 树数据
   * @description 如果传入一个函数，那么filterable会被强制启用；
   * 函数按查询词返回匹配的树，初始以空串调用一次（加载默认树）
   */
  data?:
    | Record<string, any>[]
    | ((qs: string) => Promise<Record<string, any>[]> | Record<string, any>[])

  placeholder?: string
  clearable?: boolean
  filterable?: boolean
  /**
   * 可见的节点数量限制 默认3
   */
  visibilityLimit?: number

  /**
   * 只读态最多展示的标签数
   * @description 未设置时展示全部；超出部分折叠为 `+N`，悬停 `+N` 气泡查看全部标签
   */
  readonlyVisibilityLimit?: number

  /**
   * @default '280px'
   */
  minWidth?: string
  /**
   * 弹框宽度
   * @default 跟随触发元素的宽度
   */
  width?: string
  contentStyle?: CSSProperties | string
  contentClass?: unknown
}

export interface MultiTreeSelectEmits {
  (e: 'clear'): void
  (e: 'update:modelValue', value: any[]): void
  (e: 'change', checked: Record<string, any>[]): void
}

export interface _MultiTreeSelectExposed {}

/** 树形多选组件组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type MultiTreeSelectExposed = DeconstructValue<_MultiTreeSelectExposed>
