import type {
  TreeSelectEmits as TreeSelectEmitsBase,
  TreeSelectPropsBase
} from '@veltra/ui-shared/tree-select/types.ts'

export type { TreeSelectExposed, _TreeSelectExposed } from '@veltra/ui-shared/tree-select/types.ts'

import type { TreeProps } from './tree'

export interface TreeSelectProps
  extends
    TreeSelectPropsBase,
    Omit<
      TreeProps,
      | 'selected'
      | 'checked'
      | 'selectable'
      | 'checkable'
      | 'data'
      | 'expandAll'
      | 'labelKey'
      | 'valueKey'
      | 'childrenKey'
    > {
  /**
   * @default '280px'
   */
  minWidth?: string
  /**
   * 弹框宽度
   * @default 跟随触发元素的宽度
   */
  width?: string
}

export interface TreeSelectEmits extends TreeSelectEmitsBase {}
