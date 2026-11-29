import type { DeconstructValue, FormComponentProps } from '@veltra/utils'

/** 级联节点上两端共有的展示字段 */
export interface CascadeNodeFields {
  visible: boolean
  value: string
  label: string
}

/** 级联选择器公共属性。同语义字段与 desktop 一致，端专属交互在各端 extends */
export interface CascadePropsBase extends FormComponentProps {
  /**
   * @default '/'
   */
  separator?: string
  modelValue?: string[] | string
  labelKey?: string
  /**
   * 兜底展示文案
   * @description 单选 modelValue 未命中数据时展示 text（如回显路径已不在选项中），命中时展示节点 label 路径
   */
  text?: string
  valueKey?: string
  placeholder?: string
  clearable?: boolean
  childrenKey?: string
  strict?: boolean
  /**
   * 是否展示/提交完整路径
   * @default true
   * false 时显示、modelValue、update:label 均只体现选中叶子节点
   */
  showFullPath?: boolean
  data?: Record<string, any>[]

  multiple?: boolean
  filterable?: boolean
  visibilityLimit?: number
}

export interface CascadeEmits {
  (e: 'update:label', label?: string | string[]): void
  (e: 'update:modelValue', value?: string | string[]): void
  (
    e: 'change',
    items: (Record<string, any> & { fullLabel?: string })[],
    fullLabels?: string[]
  ): void
  (
    e: 'change',
    item: (Record<string, any> & { fullLabel?: string }) | undefined,
    fullLabel?: string
  ): void
  (e: 'clear'): void
}

export interface _CascadeExposed {}

/** 级联选择器组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type CascadeExposed = DeconstructValue<_CascadeExposed>
