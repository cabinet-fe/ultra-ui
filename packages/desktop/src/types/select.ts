import type { SelectBaseEmits, SelectBaseProps } from '@veltra/ui-shared/select/types.ts'
import type { DeconstructValue } from '@veltra/utils'
import type { ShallowRef } from 'vue'

export interface SelectProps extends SelectBaseProps {
  /**
   * 标签字段
   * @default 'label'
   * @description 显式配置时 update:text 回发 `row[labelKey]` 原始取值；未配置时回发展示文案（labelTemplate 渲染结果）
   */
  labelKey?: string
  /**
   * 标签展示模板
   * @description `{fieldKey}` 占位符按选项行字段插值（支持嵌套路径取值），
   * 模板引用的字段在行中取不到时整体回退 `row[labelKey]`；
   * 配置后下拉选项与选中回显等展示文案统一渲染模板结果；
   * update:text 回发显式配置的 `labelKey` 原始取值，未配置 labelKey 时回发模板渲染结果
   * @example '{label}（{code}）'
   */
  labelTemplate?: string
  minWidth?: string
  /**
   * 弹框宽度
   * @default 跟随触发元素的宽度
   */
  width?: string
}

export interface SelectEmits extends SelectBaseEmits {}

export interface _SelectExposed {
  infoText: ShallowRef<string | number>
}

export type SelectExposed = DeconstructValue<_SelectExposed>
