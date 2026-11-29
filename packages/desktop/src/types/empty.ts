import type { EmptyBaseProps } from '@veltra/ui-shared/empty/types.ts'

export type { EmptyEmits, EmptyExposed, _EmptyExposed } from '@veltra/ui-shared/empty/types.ts'

export interface EmptyProps extends EmptyBaseProps {
  /**
   * 块级模式：撑满父容器并将内容水平垂直居中
   * @description 默认 inline-block，是否居中取决于父容器
   */
  block?: boolean
}
