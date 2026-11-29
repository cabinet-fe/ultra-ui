import type {
  MultiSelectBaseEmits,
  MultiSelectBaseProps
} from '@veltra/ui-shared/multi-select/types.ts'
import type { DeconstructValue } from '@veltra/utils'

export interface MultiSelectProps extends MultiSelectBaseProps {
  /**
   * 标签展示模板
   * @description `{fieldKey}` 占位符按选项行字段插值（支持嵌套路径取值），
   * 模板引用的字段在行中取不到时整体回退 `row[labelKey]`；
   * 配置后下拉选项、已选标签等展示文案统一渲染模板结果
   * @example '{label}（{code}）'
   */
  labelTemplate?: string
  minWidth?: string
  /**
   * @default '220px'
   */
  width?: string
}

export interface MultiSelectEmits extends MultiSelectBaseEmits {}

export interface _MultiSelectExposed {}

/** multi-select组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type MultiSelectExposed = DeconstructValue<_MultiSelectExposed>
