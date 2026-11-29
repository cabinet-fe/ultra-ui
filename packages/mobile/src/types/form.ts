import type { FormProps as FormBaseProps } from '@veltra/ui-shared/form/types.ts'

export interface FormProps extends FormBaseProps {
  /** 分组标题：渲染在卡片列表顶部，与 #header 插槽二选一，插槽优先 */
  title?: string
}

export type { FormEmits, FormExposed, _FormExposed } from '@veltra/ui-shared/form/types.ts'
