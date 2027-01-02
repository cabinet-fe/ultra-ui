import { debounce, o } from '@cat-kit/core'
import { fieldKey, getFieldValue, renderLabelTemplate } from '@veltra/utils'
import { computed, shallowRef, watch, type ComputedRef, type ShallowRef } from 'vue'

/** 远程选项函数 */
type RemoteOptions = (qs: string) => Promise<Record<string, any>[]> | Record<string, any>[]

/** 单选 / 多选数据源所需的最小 props 结构（desktop / mobile 的 SelectProps、MultiSelectProps 均满足） */
export interface SelectOptionsProps {
  options?: Record<string, any>[] | RemoteOptions
  labelKey?: string
  valueKey?: string
  creatable?: boolean
  /** labelTemplate 渲染结果同样参与本地过滤匹配；未提供时行为不变 */
  labelTemplate?: string
}

export interface UseSelectOptionsOptions {
  props: SelectOptionsProps
  /**
   * 查询防抖是否领先触发（@cat-kit/core debounce 的 immediate）
   * - true：leading + trailing，首次立即执行，连续调用在窗口结束后以最后参数补发一次
   * - false：纯 trailing，窗口结束后执行最后一次调用
   */
  immediate: boolean
}

export interface UseSelectOptionsReturned {
  queryString: ShallowRef<string>
  loading: ShallowRef<boolean>
  /** 展示的选项（含待创建临时项） */
  options: ComputedRef<Record<string, any>[]>
  /** 所有选项（含已创建项，不含临时项） */
  allOptions: ComputedRef<Record<string, any>[]>
  /** 将临时选项转正为已创建选项 */
  temOptionsToCreatedOptions: () => void
  clearCreatedOptions: () => void
}

// 允许创建的实现
// 1. 在过滤时将选项加入待选列表中
// 2. 如果选择了该临时选项，则取消该选项的临时标记并并入已创建列表
// 3. 多次创建累计保留，已创建项参与后续过滤匹配

export function useSelectOptions(params: UseSelectOptionsOptions): UseSelectOptionsReturned {
  const { props, immediate } = params

  const queryString = shallowRef('')

  const loading = shallowRef(false)
  /** 远程请求序号；响应返回时序号不一致说明已有更新的请求，结果作废 */
  let remoteSeq = 0

  const remoteOptions = shallowRef<Record<string, any>[]>([])
  const filteredOptions = shallowRef<Record<string, any>[]>([])
  const tempOptions = shallowRef<({ __isTemp: true } & Record<string, any>)[]>([])
  const createdOptions = shallowRef<({ __isTemp: false } & Record<string, any>)[]>([])

  function getSourceOptions(propsOptions: SelectOptionsProps['options']) {
    if (typeof propsOptions === 'function') return remoteOptions.value
    return [...createdOptions.value, ...(propsOptions ?? [])]
  }

  /** 无查询时同步展示完整列表（含已创建项），避免选择后等高亮索引错位 */
  function resetToSourceOptions() {
    if (typeof props.options === 'function') {
      tempOptions.value = []
      return
    }
    filteredOptions.value = getSourceOptions(props.options)
    tempOptions.value = []
  }

  function temOptionsToCreatedOptions() {
    if (!tempOptions.value.length) return

    const valueKey = fieldKey(props.valueKey, 'value')
    const existingValues = new Set(
      createdOptions.value.map((item) => getFieldValue(item, valueKey))
    )
    const nextCreated: ({ __isTemp: false } & Record<string, any>)[] = []
    for (const item of tempOptions.value) {
      if (!existingValues.has(getFieldValue(item, valueKey))) {
        nextCreated.push({ ...item, __isTemp: false })
      }
    }

    if (nextCreated.length) {
      createdOptions.value = [...createdOptions.value, ...nextCreated]
    }
    // 立即清掉临时项并回到完整列表，不等待过滤防抖
    resetToSourceOptions()
  }

  function clearCreatedOptions() {
    createdOptions.value = []
    resetToSourceOptions()
  }

  const setTempOption = (qs: string, options?: Record<string, any>[]) => {
    if (!qs?.trim() || !props.creatable) {
      tempOptions.value = []
      return
    }
    const labelKey = fieldKey(props.labelKey, 'label')
    const valueKey = fieldKey(props.valueKey, 'value')
    const exactMatch = options
      ? options.some((option) => getFieldValue(option, labelKey) === qs)
      : false

    if (exactMatch) {
      tempOptions.value = []
      return
    }

    const temp: { __isTemp: true } & Record<string, any> = { __isTemp: true }
    o(temp).set(labelKey, qs)
    o(temp).set(valueKey, qs)
    tempOptions.value = [temp]
  }

  const allOptions = computed(() => {
    const { options } = props
    if (typeof options === 'function') {
      if (!createdOptions.value.length) return remoteOptions.value
      const valueKey = fieldKey(props.valueKey, 'value')
      const remoteValues = new Set(remoteOptions.value.map((item) => getFieldValue(item, valueKey)))
      const uniqueCreated = createdOptions.value.filter(
        (item) => !remoteValues.has(getFieldValue(item, valueKey))
      )
      return [...uniqueCreated, ...remoteOptions.value]
    }
    return [...createdOptions.value, ...(options ?? [])]
  })

  /**
   * 展示的选项
   * @description 已创建选项并入过滤数据源参与匹配；临时选项（待创建）固定置顶
   */
  const options = computed(() => {
    const { options } = props

    if (typeof options === 'function') {
      return tempOptions.value.length
        ? [...tempOptions.value, ...remoteOptions.value]
        : remoteOptions.value
    }

    return [...tempOptions.value, ...filteredOptions.value]
  })

  const applyLocalFilter = (qs: string, propsOptions: Record<string, any>[] | undefined) => {
    const labelKey = fieldKey(props.labelKey, 'label')
    const sourceOptions = [...createdOptions.value, ...(propsOptions ?? [])]

    if (!qs) {
      filteredOptions.value = sourceOptions
      setTempOption(qs, filteredOptions.value)
      return
    }

    const _filteredOptions = sourceOptions.filter((item) => {
      if (getFieldValue(item, labelKey)?.includes(qs)) return true
      // labelTemplate 渲染结果同样参与匹配（如按编码搜索）
      return renderLabelTemplate(props.labelTemplate, item)?.includes(qs) ?? false
    })

    setTempOption(qs, _filteredOptions)
    filteredOptions.value = _filteredOptions
  }

  // 仅对「有查询词」的本地过滤做防抖；清空查询同步生效，避免选中后列表延迟重建
  const debouncedLocalFilter = debounce(
    () => {
      // 防抖回调晚于清空查询或数据源替换到达时，以执行时的最新查询词与数据源为准
      const latestOptions = props.options
      if (typeof latestOptions === 'function') return
      applyLocalFilter(queryString.value, latestOptions)
    },
    200,
    immediate
  )

  const debouncedRemoteFilter = debounce(
    async () => {
      const latestOptions = props.options
      if (typeof latestOptions !== 'function') return
      const qs = queryString.value
      const seq = ++remoteSeq
      loading.value = true
      try {
        const options = await latestOptions(qs)
        // 响应到达时查询词、数据源已变化或已有更新的请求，过期结果直接丢弃
        if (seq !== remoteSeq || qs !== queryString.value || props.options !== latestOptions) return
        remoteOptions.value = options ?? []
        setTempOption(qs, remoteOptions.value)
      } finally {
        if (seq === remoteSeq) loading.value = false
      }
    },
    200,
    immediate
  )

  watch(
    [queryString, () => props.options, createdOptions],
    ([qs, propsOptions], prev) => {
      if (typeof propsOptions === 'function') {
        // 远程模式下仅查询词或远程函数变化时发起请求，避免 createdOptions 变更触发额外请求
        if (prev && qs === prev[0] && propsOptions === prev[1]) return
        // 查询词或数据源变化时立即清掉上一轮临时项，避免等待防抖/请求或请求失败时滞留旧项
        tempOptions.value = []
        debouncedRemoteFilter()
        return
      }

      // 切回本地数据源时作废在途远程请求并复位 loading
      remoteSeq++
      loading.value = false

      if (!qs) {
        applyLocalFilter('', propsOptions)
        return
      }

      debouncedLocalFilter()
    },
    { immediate: true }
  )

  return {
    queryString,
    loading,
    options,
    allOptions,
    temOptionsToCreatedOptions,
    clearCreatedOptions
  }
}
