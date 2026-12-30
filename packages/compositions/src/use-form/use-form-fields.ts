import { copy, isObj } from '@cat-kit/core'
import type { FormFieldItem } from '@veltra/utils'
import { nextTick, shallowRef, watch } from 'vue'

export interface UseFormFieldsProps {
  model?: Record<string, any>
  initialModel?: Record<string, any>
}

/** 按快照写回 model：删除新增键、双普通对象原地递归、其余非原始值深拷贝防污染快照 */
function applySnapshot(target: Record<string, any>, source: Record<string, any>) {
  for (const key of Object.keys(target)) {
    if (!(key in source)) delete target[key]
  }
  for (const key of Object.keys(source)) {
    const src = source[key]
    const dst = target[key]
    if (isObj(src) && isObj(dst)) {
      applySnapshot(dst, src)
    } else {
      target[key] = src !== null && typeof src === 'object' ? copy(src) : src
    }
  }
}

export function useFormFields({ props }: { props: UseFormFieldsProps }) {
  const fields = new Map<string, Set<FormFieldItem>>()
  const initialSnapshot = shallowRef<Record<string, any> | undefined>()
  let willValidate = true
  let resetToken = 0

  watch(
    () => props.model,
    (model) => {
      initialSnapshot.value = model ? copy(model) : undefined
    },
    { immediate: true, deep: false }
  )

  function registerField(field: string, item: FormFieldItem) {
    const set = fields.get(field) ?? new Set<FormFieldItem>()
    set.add(item)
    fields.set(field, set)
  }

  function unregisterField(field: string, item?: FormFieldItem) {
    const set = fields.get(field)
    if (!set) return
    if (item) {
      set.delete(item)
      if (!set.size) fields.delete(field)
    } else {
      fields.delete(field)
    }
  }

  function clearValidate() {
    for (const set of fields.values()) {
      for (const item of set) item.clearValidate?.()
    }
  }

  async function validate(keys?: string[]) {
    const sets = keys ? keys.map((k) => fields.get(k)).filter(Boolean) : [...fields.values()]
    const items = sets.flatMap((set) => [...set!])
    return (await Promise.all(items.map((item) => item.validate()))).every(Boolean)
  }

  function reset() {
    if (!props.model || !initialSnapshot.value) return
    willValidate = false
    const token = ++resetToken
    applySnapshot(props.model, initialSnapshot.value)
    clearValidate()
    nextTick(() => {
      if (token === resetToken) willValidate = true
    })
  }

  return {
    fields,
    registerField,
    unregisterField,
    validate,
    clearValidate,
    reset,
    shouldValidate: () => willValidate,
    getBaselineModel: () => props.initialModel ?? initialSnapshot.value
  }
}
