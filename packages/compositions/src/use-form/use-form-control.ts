import { o } from '@cat-kit/core'
import {
  FORM_EMPTY_CONTENT,
  getFieldValue,
  injectFormContext,
  isFieldModified,
  type FormComponentProps
} from '@veltra/utils'
import {
  computed,
  getCurrentInstance,
  h,
  inject,
  provide,
  shallowRef,
  type FunctionalComponent,
  type InjectionKey,
  type Ref
} from 'vue'

import { useFormFallbackProps } from '../use-fallback-props'

type Emit = (...args: any[]) => void
export const controlChangeKey: InjectionKey<Emit | undefined> = Symbol('formItemChange')

/** 控件持有自己的 model 和展示逻辑，表单只提供数据与当前端的布局。 */
export function useFormControl<T, E extends Emit | undefined = undefined>(
  props: FormComponentProps & { modelValue?: T },
  localModel?: Ref<T>,
  emitEvent?: E
) {
  const local = localModel ?? (shallowRef() as Ref<T>)
  const { formProps, FormItemLayout, getBaselineModel } = injectFormContext()
  const fallback = useFormFallbackProps([formProps ?? {}, props])
  const instance = getCurrentInstance()!
  const onChange = inject(controlChangeKey, undefined)
  // 组合控件只上报自身的 change，内部输入框、复选框的事件在此截止。
  if (onChange) provide(controlChangeKey, undefined)
  const emit =
    onChange && emitEvent
      ? (event: string, ...args: any[]) => {
          emitEvent(event, ...args)
          if (event === 'change') onChange(...args)
        }
      : emitEvent

  const model = formProps
    ? computed<T>({
        get() {
          if (!props.field || !formProps.model) return local.value
          const value = getFieldValue(formProps.model, props.field)
          return value === undefined ? props.modelValue : value
        },
        set(value) {
          if (!props.field || !formProps.model) {
            local.value = value
            return
          }
          if (fallback.readonly.value) return
          o(formProps.model).set(props.field, value)
          instance.emit('update:modelValue', value)
        }
      })
    : local

  const FormControl: FunctionalComponent = (_, { slots }) => {
    const field = props.field
    if (!FormItemLayout || !field) {
      const content = slots.default?.()
      return content?.length === 1 ? content[0] : content
    }

    const baseline = formProps?.showModified && formProps.model && getBaselineModel?.()
    const value = baseline && getFieldValue(baseline, field)
    const modified = baseline && isFieldModified(getFieldValue(formProps.model, field), value)

    function preview() {
      if (value == null || value === '' || (Array.isArray(value) && !value.length)) {
        return FORM_EMPTY_CONTENT
      }
      if (slots.preview) return slots.preview({ value })
      if (Array.isArray(value)) return value.join('、')
      return typeof value === 'object' ? JSON.stringify(value) : String(value)
    }

    return h(
      FormItemLayout,
      { item: props },
      { default: slots.default, preview: modified ? preview : undefined }
    )
  }

  return { ...fallback, model, FormControl, emit: emit as E }
}
