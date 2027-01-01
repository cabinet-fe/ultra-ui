import { $n, isUndef, n } from '@cat-kit/core'
import { Tween } from '@veltra/utils'
import { computed, shallowRef, watch } from 'vue'

/** 数字输入组件两端共享的配置（与两端 Props 结构兼容） */
export interface NumberInputSharedProps {
  modelValue?: number
  currency?: boolean
  precision?: number
  minPrecision?: number
  maxPrecision?: number
  /** 步进, 指定为数字时开启累加按钮并将该值作为累加的步长, 为 true 则步长默认为 1 */
  step?: boolean | number
  max?: number
  min?: number
  multiple?: number
}

/** 可写的数值模型（defineModel ref 或 getter/setter computed 均可） */
export interface NumberInputModel {
  value: number | undefined
}

export interface UseNumberInputOptions {
  /** 响应式 props 对象（组件直接传 defineProps 结果） */
  props: NumberInputSharedProps
  model: NumberInputModel
  /** 原生输入框 getter：货币格式化与步进动画写回 DOM 时需要 */
  getInputEl?: () => HTMLInputElement | undefined
  /** 当前是否禁用（两端经表单降级后得到的 disabled） */
  isDisabled?: () => boolean
  /** 清除按钮当前是否可见（桌面端受 hover 影响） */
  showClear?: () => boolean
  onClear?: () => void
  onChange?: (value: number | undefined) => void
}

export function useNumberInput(options: UseNumberInputOptions) {
  const { props, model } = options

  const displayed = shallowRef('')
  const focused = shallowRef(false)

  const showStep = computed(() => props.step !== undefined && props.step !== false)

  const stepVal = computed<number>(() => {
    const { step } = props
    if (step === undefined) return 1
    return typeof step === 'boolean' ? 1 : step
  })

  const increasable = computed(() => {
    const { max, multiple } = props
    if (isUndef(max) || isUndef(model.value)) return true
    const rawValue = multiple ? $n.div(model.value, multiple) : model.value
    return rawValue < max
  })

  const reducible = computed(() => {
    const { min, multiple } = props
    if (isUndef(min) || isUndef(model.value)) return true
    const rawValue = multiple ? $n.div(model.value, multiple) : model.value
    return rawValue > min
  })

  function getDisplayed(num?: number): string {
    if (!num && num !== 0) return ''

    const { currency, precision, minPrecision, multiple } = props
    const displayValue = multiple ? $n.div(num, multiple) : num
    const maxPrecision =
      props.maxPrecision ??
      Math.max(
        String(displayValue).split('.')[1]?.length ?? 0,
        String(stepVal.value).split('.')[1]?.length ?? 0
      )

    return currency
      ? n(displayValue).currency('CNY', { precision, minPrecision, maxPrecision })
      : n(displayValue).fixed(precision ?? { minPrecision, maxPrecision })
  }

  watch(
    [() => model.value, focused, () => props.currency],
    ([modelValue, inputFocused]) => {
      if (inputFocused) return
      displayed.value = getDisplayed(modelValue)
    },
    { immediate: true }
  )

  function parseDisplayed(str: string): number | undefined {
    if (!str) return undefined

    const number = +str.replace(/,/g, '')
    const { multiple } = props

    let result: number | undefined
    if (isNaN(number)) {
      if (model.value === undefined) return undefined
      result = multiple ? $n.div(model.value, multiple) : model.value
    } else {
      result = number
    }

    if (result === undefined) return undefined

    const { precision, maxPrecision, minPrecision } = props

    const fixedResult = +n(result).fixed(precision ?? { minPrecision, maxPrecision })

    return multiple ? $n.mul(fixedResult, multiple) : fixedResult
  }

  function getValidValue<T extends undefined | number>(val: T): T {
    if (val === undefined) return val
    const { min, max, multiple } = props

    if (multiple) {
      const rawVal = $n.div(val, multiple)
      let validRawVal = rawVal
      if (min !== undefined && rawVal < min) validRawVal = min
      if (max !== undefined && rawVal > max) validRawVal = max
      return $n.mul(validRawVal, multiple) as T
    }

    if (min !== undefined && val < min) return min as T
    if (max !== undefined && val > max) return max as T
    return val
  }

  function formatCurrency(input: string, caret: number) {
    const clean = (s: string) => {
      const [int = '', ...frac] = s
        .replace(/[^\d.-]/g, '')
        .replace(/(?!^)-/g, '')
        .split('.')
      return frac.length ? `${int}.${frac.join('')}` : int
    }
    const raw = clean(input)
    const [int = '', frac] = raw.split('.')
    const neg = int[0] === '-' ? '-' : ''
    const digits = neg ? int.slice(1) : int
    let out = digits.slice(0, digits.length % 3 || 3)
    for (let i = out.length; i < digits.length; i += 3) out += ',' + digits.slice(i, i + 3)
    const formatted = neg + out + (frac !== undefined ? `.${frac}` : '')
    const left =
      caret <= 0 ? 0 : caret >= input.length ? raw.length : clean(input.slice(0, caret)).length
    let cursor = 0
    for (let count = 0; count < left && cursor < formatted.length; cursor++) {
      if (formatted[cursor] !== ',') count++
    }
    return { formatted, raw, cursor }
  }

  function handleUpdateModelValue(input: string): void {
    if (!props.currency) {
      model.value = getValidValue(parseDisplayed(input))
      displayed.value = input
      return
    }

    const el = options.getInputEl?.()
    const { formatted, raw, cursor } = formatCurrency(input, el?.selectionStart ?? input.length)
    if (el) {
      if (el.value !== formatted) el.value = formatted
      if (el === document.activeElement && el.selectionStart !== cursor) {
        el.setSelectionRange(cursor, cursor)
      }
    }
    model.value = getValidValue(parseDisplayed(raw))
    displayed.value = formatted
  }

  function handleClear(): void {
    if (options.showClear && !options.showClear()) return
    model.value = undefined
    displayed.value = ''
    options.onClear?.()
  }

  function handleChange(): void {
    options.onChange?.(model.value)
  }

  const tween = new Tween(
    { n: model.value ?? 0 },
    {
      onUpdate(state) {
        const el = options.getInputEl?.()
        if (!el) return
        const { multiple } = props
        // 如果存在倍数，tween.state.n 存储的是原始值，需要乘以倍数后传给 getDisplayed
        const actualValue = multiple ? $n.mul(state.n, multiple) : state.n
        el.value = getDisplayed(actualValue)
      },
      // 动画进行的过程值有可能被改变, 因此在onComplete中确保还原的是原本的值
      onComplete() {
        const el = options.getInputEl?.()
        if (!el) return
        el.value = getDisplayed(model.value)
      }
    }
  )

  /**
   * 步进后更新输入框的展示值
   * 步长为 1 时直接展示目标值, 不播放数字滚动动画
   * @param rawFrom 步进前的原始值（存在倍数时为除以倍数后的值）
   * @param rawTarget 步进后的原始值（存在倍数时为除以倍数后的值）
   */
  function updateStepDisplay(rawFrom: number, rawTarget: number): void {
    tween.state.n = rawFrom

    if (stepVal.value === 1) {
      tween.state.n = rawTarget
      const el = options.getInputEl?.()
      if (!el) return
      const { multiple } = props
      el.value = getDisplayed(multiple ? $n.mul(rawTarget, multiple) : rawTarget)
      return
    }

    tween.to({ n: rawTarget })
  }

  function increase(): void {
    if (options.isDisabled?.()) return
    const { multiple } = props
    const val = model.value ?? 0

    if (multiple) {
      const rawVal = $n.div(val, multiple)
      const newRawVal = $n.plus(rawVal, stepVal.value)
      const target = getValidValue($n.mul(newRawVal, multiple))
      model.value = target
      updateStepDisplay($n.div(val, multiple), $n.div(target, multiple))
    } else {
      const target = getValidValue($n.plus(val, stepVal.value))
      model.value = target
      updateStepDisplay(val, target)
    }
  }

  function decrease(): void {
    if (options.isDisabled?.()) return
    const { multiple } = props
    const val = model.value ?? 0

    if (multiple) {
      const rawVal = $n.div(val, multiple)
      const newRawVal = $n.minus(rawVal, stepVal.value)
      const target = getValidValue($n.mul(newRawVal, multiple))
      model.value = target
      updateStepDisplay($n.div(val, multiple), $n.div(target, multiple))
    } else {
      const target = getValidValue($n.minus(val, stepVal.value))
      model.value = target
      updateStepDisplay(val, target)
    }
  }

  function handleKeydown(e: KeyboardEvent): void {
    if (!props.step) return
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      return increase()
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      return decrease()
    }
  }

  function handleFocus(): void {
    focused.value = true

    // 如果初始值和当前设置的精度不匹配则进行精度修正
    if (model.value === undefined) return
    const { precision, maxPrecision, minPrecision, multiple } = props

    if (multiple) {
      const rawVal = $n.div(model.value, multiple)
      const fixedRawVal = +n(rawVal).fixed(precision ?? { maxPrecision, minPrecision })
      model.value = $n.mul(fixedRawVal, multiple)
    } else {
      model.value = +n(model.value).fixed(precision ?? { maxPrecision, minPrecision })
    }
  }

  function handleBlur(): void {
    focused.value = false
  }

  return {
    displayed,
    getDisplayed,
    showStep,
    increasable,
    reducible,
    handleUpdateModelValue,
    handleClear,
    handleChange,
    increase,
    decrease,
    handleKeydown,
    handleFocus,
    handleBlur
  }
}
