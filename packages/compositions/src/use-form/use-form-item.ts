import {
  extractNormalVNodes,
  getFieldValue,
  injectFormContext,
  provideFormContext,
  validateField,
  type ComponentSize,
  type FormComponentProps,
  type FormFieldItem
} from '@veltra/utils'
import {
  cloneVNode,
  computed,
  onScopeDispose,
  onWatcherCleanup,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type SetupContext,
  type VNode
} from 'vue'

import { useFallbackProps } from '../use-fallback-props'

export interface UseFormItemProps extends FormComponentProps {
  labelWidth?: string | number
  labelPosition?: 'top' | 'left'
}

export interface UseFormItemOptions {
  props: UseFormItemProps
  onControlChange: (...args: any[]) => void
  /** 除 readonly 外需要跳过校验并清错的额外条件（如 desktop 的 span=0 隐藏） */
  hidden?: MaybeRefOrGetter<boolean>
}

export function useFormItem({ props, onControlChange, hidden }: UseFormItemOptions) {
  const formCtx = injectFormContext()
  const { formProps, registerField, unregisterField, shouldValidate, handleFieldUpdate } = formCtx

  const { size, disabled, readonly } = useFallbackProps([formProps ?? {}, props], {
    size: 'default' as ComponentSize,
    disabled: false,
    readonly: false
  })

  const labelPosition = computed(() => props.labelPosition ?? formProps?.labelPosition ?? 'left')

  // 表单内向下透传单项覆盖的 size / disabled / readonly，手写 UFormItem 无需在子控件重复声明
  if (formCtx.inForm) {
    provideFormContext({
      formProps: {
        get model() {
          return formProps?.model
        },
        get noTips() {
          return formProps?.noTips
        },
        get labelWidth() {
          return props.labelWidth ?? formProps?.labelWidth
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
      validateFields: formCtx.validateFields,
      shouldValidate,
      handleFieldUpdate: handleFieldUpdate!
    })
  }

  const errorTip = shallowRef<string>()
  let validateSeq = 0
  let latestValidatePromise: Promise<boolean> = Promise.resolve(true)

  const clearValidate = () => {
    ++validateSeq
    latestValidatePromise = Promise.resolve(true)
    errorTip.value = ''
  }

  const fieldItem: FormFieldItem = {
    clearValidate,
    async validate() {
      if (!props.field || !formProps?.model || !props.rules || readonly.value || toValue(hidden)) {
        clearValidate()
        return true
      }

      const seq = ++validateSeq
      latestValidatePromise = validateField(formProps.model, props.field, props.rules).then(
        (tip) => {
          if (seq !== validateSeq) return latestValidatePromise
          errorTip.value = tip
          return !tip
        }
      )
      return latestValidatePromise
    }
  }

  watch(
    () => readonly.value || Boolean(toValue(hidden)),
    (skip) => {
      if (skip) clearValidate()
    }
  )

  watch(
    () => props.field,
    (field, oldField) => {
      if (oldField) unregisterField?.(oldField, fieldItem)
      if (field) registerField?.(field, fieldItem)
    },
    { immediate: true }
  )

  watch(
    [() => formProps?.model, () => props.field],
    ([model, field]) => {
      if (!field || !model) return
      const stop = watch(
        () => getFieldValue(model, field),
        (value) => {
          handleFieldUpdate?.(field, value)
          if (shouldValidate?.() !== false) fieldItem.validate().catch(() => {})
        },
        { deep: true }
      )
      onWatcherCleanup(stop)
    },
    { immediate: true }
  )

  onScopeDispose(() => {
    if (props.field) unregisterField?.(props.field, fieldItem)
  })

  /** 承载默认插槽并拦截控件 change；必须经填充插槽接收内容，保证父级重渲染时动态 props 同步更新 */
  function ContentSlot(_: unknown, { slots }: SetupContext) {
    return extractNormalVNodes(slots.default?.() ?? []).map((node: VNode) =>
      !node || typeof node.type === 'symbol'
        ? node
        : cloneVNode(node, { onChange: onControlChange })
    )
  }

  return { formProps, size, disabled, readonly, labelPosition, errorTip, ContentSlot }
}
