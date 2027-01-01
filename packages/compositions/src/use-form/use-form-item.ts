import {
  getFieldValue,
  injectFormContext,
  provideFormContext,
  validateField,
  type FormComponentProps,
  type FormFieldItem
} from '@veltra/utils'
import {
  computed,
  onWatcherCleanup,
  provide,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter
} from 'vue'

import { useFormFallbackProps } from '../use-fallback-props'
import { controlChangeKey } from './use-form-control'

export type UseFormItemProps = FormComponentProps

export interface UseFormItemOptions {
  props: UseFormItemProps
  onControlChange?: (...args: any[]) => void
  /** 除 readonly 外需要跳过校验并清错的额外条件（如 desktop 的 span=0 隐藏） */
  hidden?: MaybeRefOrGetter<boolean>
}

export function useFormItem({ props, onControlChange, hidden }: UseFormItemOptions) {
  const form = injectFormContext()
  const { formProps, registerField, unregisterField, shouldValidate, handleFieldUpdate } = form
  const { size, disabled, readonly } = useFormFallbackProps([formProps ?? {}, props])
  const labelPosition = computed(() => props.labelPosition ?? formProps?.labelPosition ?? 'left')

  provide(controlChangeKey, onControlChange)
  // 表单项只下发继承值，内部控件不再自动包裹第二层布局。
  if (formProps) {
    provideFormContext({
      formProps: {
        get model() {
          return formProps.model
        },
        get noTips() {
          return formProps.noTips
        },
        get labelWidth() {
          return props.labelWidth ?? formProps.labelWidth
        },
        get labelPosition() {
          return labelPosition.value
        },
        get size() {
          return size.value
        },
        get disabled() {
          return disabled.value
        },
        get readonly() {
          return readonly.value
        }
      },
      registerField: registerField!,
      unregisterField: unregisterField!,
      validateFields: form.validateFields,
      shouldValidate,
      handleFieldUpdate: handleFieldUpdate!
    })
  }

  const errorTip = shallowRef<string>()
  const skip = computed(() => readonly.value || !!toValue(hidden))
  const fieldItem: FormFieldItem = {
    clearValidate,
    validate() {
      const { field, rules } = props
      if (!field || !formProps?.model || !rules || skip.value) {
        return clearValidate()
      }
      const pending = validateField(formProps.model, field, rules).then((tip) => {
        if (fieldItem.validation === pending) errorTip.value = tip
        return !tip
      })
      return (fieldItem.validation = pending)
    }
  }

  function clearValidate() {
    errorTip.value = ''
    return (fieldItem.validation = Promise.resolve(true))
  }

  watch(skip, (skipped) => {
    if (skipped) clearValidate()
  })

  watch(
    [() => formProps?.model, () => props.field],
    ([model, field]) => {
      if (!field || !model) return
      registerField?.(field, fieldItem)
      const stop = watch(
        () => getFieldValue(model, field),
        (value) => {
          handleFieldUpdate?.(field, value, fieldItem)
          if (shouldValidate?.() !== false) fieldItem.validate().catch(() => {})
        },
        { deep: true }
      )
      onWatcherCleanup(() => {
        stop()
        unregisterField?.(field, fieldItem)
        clearValidate()
      })
    },
    { immediate: true }
  )

  return { formProps, size, disabled, readonly, labelPosition, errorTip }
}
