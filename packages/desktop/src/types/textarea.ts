import type {
  TextareaBaseEmits,
  TextareaBaseExposed,
  TextareaBaseProps,
  _TextareaBaseExposed
} from '@veltra/ui-shared/textarea/types.ts'

export interface TextareaProps extends TextareaBaseProps {}

export interface TextareaEmits extends TextareaBaseEmits {}

export interface _TextareaExposed extends _TextareaBaseExposed {}

/** textarea组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type TextareaExposed = TextareaBaseExposed
