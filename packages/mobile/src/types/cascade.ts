import type { TreeNode } from '@cat-kit/core'
import type {
  CascadeEmits as CascadeEmitsBase,
  CascadeNodeFields,
  CascadePropsBase
} from '@veltra/ui-shared/cascade/types.ts'
import type { CSSProperties } from 'vue'

export type { CascadeExposed, _CascadeExposed } from '@veltra/ui-shared/cascade/types.ts'

export interface CascadeNode<Data extends Record<string, any> = Record<string, any>>
  extends TreeNode<Data, CascadeNode<Data>>, CascadeNodeFields {}

/** 级联选择器组件属性（移动端形态：面包屑 Tab + 底部面板） */
export interface CascadeProps extends CascadePropsBase {
  contentStyle?: CSSProperties | string
  contentClass?: unknown
}

export interface CascadeEmits extends CascadeEmitsBase {}
