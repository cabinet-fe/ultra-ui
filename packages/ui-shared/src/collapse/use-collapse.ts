import { computed, ref, watch } from 'vue'

/** 子项标识 */
export type CollapseValue = string | number

/** 手风琴模式为单值，普通模式为数组（也兼容传入单值） */
export type CollapseModelValue = CollapseValue | CollapseValue[]

export interface UseCollapseOptions {
  /** 手风琴模式：每次取当前值，保留 props 的真值语义 */
  accordion: () => boolean
  /** 是否默认折叠全部项：为真时不自动展开子项 */
  defaultCollapseAll: () => boolean
  /** 可写 modelValue：desktop 走 compositions 的 useModel，mobile 走 defineModel */
  modelValue: { value: CollapseModelValue | undefined }
  /** modelValue 赋值之后触发，用于发 change 事件 */
  onChange: (value: CollapseModelValue) => void
}

/**
 * Collapse 父子共享逻辑：展开值归一化、切换、子项注册注销与默认展开。
 * BEM、尺寸、图标、过渡与 provide 上下文仍由各端组件自己持有。
 */
export function useCollapse(options: UseCollapseOptions) {
  const { modelValue } = options

  // 本地展开值：defineModel 写值后需等父级回传才更新，连续注册子项时不能依赖 modelValue 已回流
  const currentValue = ref<CollapseModelValue | undefined>(modelValue.value)
  watch(
    () => modelValue.value,
    (next) => {
      currentValue.value = next
    }
  )

  const activeValues = computed<CollapseValue[]>(() => {
    const value = currentValue.value
    if (value === undefined || value === null) return []
    return Array.isArray(value) ? value : [value]
  })

  // 先写 modelValue 再发 change，保证外部在 change 里读到新值
  const update = (next: CollapseModelValue) => {
    modelValue.value = next
    currentValue.value = next
    options.onChange(next)
  }

  const toggle = (value: CollapseValue) => {
    if (options.accordion()) {
      update(activeValues.value[0] === value ? [] : value)
      return
    }

    const values = activeValues.value.slice()
    const index = values.indexOf(value)
    if (index > -1) values.splice(index, 1)
    else values.push(value)
    update(values)
  }

  const registeredValues = ref<CollapseValue[]>([])

  // 初始捕获 modelValue 是否具有有效初值：null / undefined / 空数组都视为没有
  const hasInitialValue =
    modelValue.value !== undefined &&
    modelValue.value !== null &&
    (!Array.isArray(modelValue.value) || modelValue.value.length > 0)

  const autoExpand = () => !options.defaultCollapseAll() && !hasInitialValue

  const register = (value: CollapseValue) => {
    if (registeredValues.value.includes(value)) return
    registeredValues.value.push(value)

    // 默认展开全部（defaultCollapseAll 为假）且外部未给初值时，自动展开该子项
    if (!autoExpand()) return

    if (options.accordion()) {
      if (registeredValues.value.length === 1) update(value)
      return
    }

    if (!activeValues.value.includes(value)) update([...activeValues.value, value])
  }

  const unregister = (value: CollapseValue) => {
    const index = registeredValues.value.indexOf(value)
    if (index > -1) registeredValues.value.splice(index, 1)
  }

  return { activeValues, toggle, register, unregister }
}
