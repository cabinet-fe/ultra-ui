import { type Component, type InjectionKey, inject, provide } from 'vue'

import type { ComponentSize } from './component-common'

export interface FormContextProps {
  labelWidth?: string | number
  labelPosition?: 'top' | 'left'
  size?: ComponentSize
  disabled?: boolean
  readonly?: boolean
  noTips?: boolean
  model?: Record<string, any>
  showModified?: boolean
  modifiedLabel?: string
}

type FormPropsLike = Partial<FormContextProps> & Record<string, any>

export interface FormFieldItem {
  validate: () => Promise<boolean>
  clearValidate?: () => void
  /** 等待其他字段期间，本项可能已启动新一轮校验 */
  validation?: Promise<boolean>
}

type DIContext = {
  formProps: FormPropsLike
  /** 由各端表单提供，控件无需依赖表单组件 */
  FormItemLayout?: Component
  getBaselineModel?: () => Record<string, any> | undefined
  registerField: (field: string, item: FormFieldItem) => void
  unregisterField: (field: string, item?: FormFieldItem) => void
  /** 校验指定字段，未传 keys 时校验全部已注册字段 */
  validateFields?: (keys?: string[]) => Promise<boolean>
  shouldValidate?: () => boolean
  /** 处理字段 model 更新（watch 触发） */
  handleFieldUpdate: (field: string, value: any, item?: FormFieldItem) => void
}

const FormComponentDIKey: InjectionKey<DIContext> = Symbol('FormComponentDIKey')

export function provideFormContext(context: DIContext): void {
  provide(FormComponentDIKey, context)
}

export function injectFormContext(): { inForm: boolean } & Partial<DIContext> {
  const context = inject(FormComponentDIKey, undefined)
  return { inForm: !!context, ...context }
}
