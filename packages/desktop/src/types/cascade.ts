import type { TreeNode } from '@cat-kit/core'
import type {
  CascadeEmits as CascadeEmitsBase,
  CascadeNodeFields,
  CascadePropsBase
} from '@veltra/ui-shared/cascade/types.ts'

export type { CascadeExposed, _CascadeExposed } from '@veltra/ui-shared/cascade/types.ts'

export interface CascadeNode<Data extends Record<string, any> = Record<string, any>>
  extends TreeNode<Data, CascadeNode<Data>>, CascadeNodeFields {}

export interface CascadeProps extends CascadePropsBase {}

export interface CascadeEmits extends CascadeEmitsBase {}

export interface PanelItem {
  key: number
  nodes: CascadeNode[]
}
