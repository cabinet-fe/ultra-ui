import type { DeconstructValue, FormComponentProps } from '@veltra/utils'
import type { CSSProperties } from 'vue'

export type TreeSelectDataLoader = (
  qs: string
) => Promise<Record<string, any>[]> | Record<string, any>[]

/** 树选择公共属性。同语义字段与 desktop 一致，端专属交互在各端 extends */
export interface TreeSelectPropsBase extends FormComponentProps {
  modelValue?: string | number

  /**
   * 兜底展示文案
   * @description modelValue 未命中树节点时展示 text（如回显数据已不在选项中），命中时展示节点 label
   */
  text?: string

  /**
   * 树数据
   * @description 如果传入一个函数，那么filterable会被强制启用；
   * 函数按查询词返回匹配的树，初始以空串调用一次（加载默认树）
   */
  data?: Record<string, any>[] | TreeSelectDataLoader

  valueKey?: string
  labelKey?: string
  childrenKey?: string
  expandAll?: boolean

  /** 自定义占位文字 */
  placeholder?: string
  clearable?: boolean
  filterable?: boolean

  contentStyle?: CSSProperties | string
  contentClass?: unknown
}

export interface TreeSelectEmits {
  (e: 'clear'): void
  (e: 'update:modelValue', value?: string | number): void
  (e: 'change', selectedData?: Record<string, any>): void
  /**
   * 选中项文案变化（用于同步父级冗余字段）
   * @description 命中节点时发出 label，清空时发出 undefined；未命中节点时，
   * 传了 text 兜底则不发出（父级文案已是事实来源），未传 text 时发出 undefined；readonly 下不发出
   */
  (e: 'update:text', text?: string): void
}

export interface _TreeSelectExposed {}

/** 树形选择器组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type TreeSelectExposed = DeconstructValue<_TreeSelectExposed>
