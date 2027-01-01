import { o } from '@cat-kit/core'
import { fieldKey, getFieldValue } from '@veltra/utils'
import { computed, shallowRef, type ComputedRef, type ShallowRef } from 'vue'

import { useSelectOptions, type SelectOptionsProps } from './use-select-options'

export interface UseMultiSelectOptionsOptions {
  props: SelectOptionsProps
  /** 查询防抖是否领先触发，透传给 useSelectOptions */
  immediate: boolean
}

export interface UseMultiSelectOptionsReturned {
  queryString: ShallowRef<string>
  loading: ShallowRef<boolean>
  /** 展示的选项（合并已创建项并去重，临时项按值去重） */
  options: ComputedRef<Record<string, any>[]>
  /** 所有选项（含已创建项） */
  allOptions: ComputedRef<Record<string, any>[]>
  /** valueKey 取值到选项的索引映射 */
  optionsMap: ComputedRef<Map<any, Record<string, any>>>
  /** 将临时选项转正为已创建选项，返回转正后的选项 */
  promoteTempOption: (option: Record<string, any>) => Record<string, any>
  /** 按查询词查找已有选项（已创建项或源选项），没有则创建新的已创建选项并返回 */
  resolveEnterOption: (qs: string) => Record<string, any>
  removeCreatedOption: (value: any) => void
  clearCreatedOptions: () => void
}

/**
 * 多选数据源：在 useSelectOptions 之上管理已创建选项的合并、去重与索引映射。
 * 勾选、暂存、提交与面板交互仍由各端组件自己持有。
 */
export function useMultiSelectOptions(
  params: UseMultiSelectOptionsOptions
): UseMultiSelectOptionsReturned {
  const { props, immediate } = params

  const labelKey = computed(() => fieldKey(props.labelKey, 'label'))
  const valueKey = computed(() => fieldKey(props.valueKey, 'value'))

  const {
    options: rawOptions,
    allOptions: rawAllOptions,
    queryString,
    loading
  } = useSelectOptions({ props, immediate })

  const createdOptions = shallowRef<Record<string, any>[]>([])

  const options = computed(() => {
    const base = rawOptions.value
    if (!props.creatable || !createdOptions.value.length) return base

    const createdValues = new Set(
      createdOptions.value.map((item) => getFieldValue(item, valueKey.value))
    )
    const deduped = base.filter(
      (item) => !(item.__isTemp && createdValues.has(getFieldValue(item, valueKey.value)))
    )
    const dedupedValues = new Set(deduped.map((item) => getFieldValue(item, valueKey.value)))
    const toAdd = createdOptions.value.filter(
      (item) => !dedupedValues.has(getFieldValue(item, valueKey.value))
    )
    return [...toAdd, ...deduped]
  })

  const allOptions = computed(() => {
    if (!props.creatable || !createdOptions.value.length) return rawAllOptions.value
    return [...createdOptions.value, ...rawAllOptions.value]
  })

  const optionsMap = computed(() => {
    return new Map<any, Record<string, any>>(
      allOptions.value.map((option) => [getFieldValue(option, valueKey.value), option])
    )
  })

  function addCreatedOption(label: any, value: any) {
    const created: Record<string, any> = {}
    o(created).set(labelKey.value, label)
    o(created).set(valueKey.value, value)
    createdOptions.value = [...createdOptions.value, created]
    return created
  }

  function promoteTempOption(option: Record<string, any>) {
    return addCreatedOption(
      getFieldValue(option, labelKey.value),
      getFieldValue(option, valueKey.value)
    )
  }

  function resolveEnterOption(qs: string) {
    const existing =
      createdOptions.value.find((item) => getFieldValue(item, valueKey.value) === qs) ??
      rawOptions.value.find((item) => !item.__isTemp && getFieldValue(item, labelKey.value) === qs)
    return existing ?? addCreatedOption(qs, qs)
  }

  function removeCreatedOption(value: any) {
    if (!createdOptions.value.length) return
    createdOptions.value = createdOptions.value.filter(
      (item) => getFieldValue(item, valueKey.value) !== value
    )
  }

  function clearCreatedOptions() {
    createdOptions.value = []
  }

  return {
    queryString,
    loading,
    options,
    allOptions,
    optionsMap,
    promoteTempOption,
    resolveEnterOption,
    removeCreatedOption,
    clearCreatedOptions
  }
}
