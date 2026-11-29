import type {
  TreeSelectEmits as TreeSelectEmitsBase,
  TreeSelectPropsBase
} from '@veltra/ui-shared/tree-select/types.ts'

export type { TreeSelectExposed, _TreeSelectExposed } from '@veltra/ui-shared/tree-select/types.ts'

/** 树形选择器组件属性（移动端形态：面板走 BottomSheet） */
export interface TreeSelectProps extends TreeSelectPropsBase {
  /**
   * 节点禁用判定
   * @description 传字段名时按节点数据该字段的真值禁用（如 lockFlag 非 0 时禁用）；
   * 传函数时由调用方自定义：`(node) => boolean` 返回真值禁用该节点。
   * 禁用节点不可选中，仍可展开查看子级
   */
  disabledNode?: string | ((data: Record<string, any>) => boolean)
}

export interface TreeSelectEmits extends TreeSelectEmitsBase {}
