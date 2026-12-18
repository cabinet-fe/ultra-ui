import {
  computePosition,
  flip,
  shift,
  arrow,
  offset,
  type ComputePositionReturn,
  type Placement
} from '@floating-ui/dom'
import { getScrollParents, setStyles } from '@veltra/utils'
import { isRef, onBeforeUnmount, watch, type Ref, type ShallowRef } from 'vue'

import { useResizeObserver } from '../use-resize-observer'

type TipDirection = 'top' | 'bottom' | 'left' | 'right'
type TipAlign = 'center' | 'start' | 'end'

interface Options {
  triggerRef: ShallowRef<HTMLElement | undefined>
  contentRef: ShallowRef<HTMLElement | undefined>
  arrowRef?: ShallowRef<HTMLElement | undefined>
  direction?: ShallowRef<TipDirection> | TipDirection
  alignment?: ShallowRef<TipAlign> | TipAlign
  arrowSize?: number
  onTriggerPositionChange?: () => void
  onBeforeUpdate?: (triggerEl: HTMLElement, contentEl: HTMLElement) => void
  onAfterUpdate?: (position: ComputePositionReturn) => void
  onPop?: (position: ComputePositionReturn) => void
}

interface PopResult {
  update: () => Promise<void>
  popperContainerId: string
}

let popperContainer: HTMLElement | null = null

const popperContainerId = 'pop-container'

export function usePop(options: Options): PopResult {
  if (!popperContainer) {
    popperContainer = document.createElement('div')
    popperContainer.id = popperContainerId
    document.body.appendChild(popperContainer)
  }

  const {
    triggerRef,
    contentRef,
    arrowRef,
    arrowSize = 10,
    onTriggerPositionChange,
    onAfterUpdate,
    onBeforeUpdate,
    direction,
    alignment,
    onPop
  } = options

  const arrowPlacementDict = { top: 'bottom', right: 'left', bottom: 'top', left: 'right' }

  function getMaybeRefValue<T>(value?: Ref<T> | T) {
    return isRef(value) ? value.value : value
  }

  function getArrowPadding(contentEl: HTMLElement, size: number) {
    const style = getComputedStyle(contentEl)
    const cornerRadius = Math.max(
      ...[
        style.borderTopLeftRadius,
        style.borderTopRightRadius,
        style.borderBottomRightRadius,
        style.borderBottomLeftRadius
      ].map((radius) => Number.parseFloat(radius) || 0)
    )
    const overhang = Math.ceil((size * (Math.SQRT2 - 1)) / 2)
    return Math.ceil(cornerRadius) + overhang
  }

  async function update(callbackOnPop = false) {
    const triggerEl = triggerRef.value
    const contentEl = contentRef.value

    if (!(triggerEl instanceof HTMLElement) || !(contentEl instanceof HTMLElement)) {
      return
    }

    onBeforeUpdate?.(triggerEl, contentEl)

    const size = `${arrowSize}px`
    const arrowEl = arrowRef?.value

    // floating-ui 的 arrow 中间件会在 computePosition 内读取箭头尺寸，
    // 必须提前写入宽高，否则首次测量为 0 导致偏移与边界计算失真
    if (arrowEl) {
      setStyles(arrowEl, { width: size, height: size })
    }

    const middleware = [offset(arrowEl ? arrowSize : 6), flip(), shift()]

    if (arrowEl) {
      middleware.push(arrow({ element: arrowEl, padding: getArrowPadding(contentEl, arrowSize) }))
    }

    const _direction = getMaybeRefValue(direction) ?? 'top'
    const _alignment = getMaybeRefValue(alignment) ?? 'center'

    const position = await computePosition(triggerEl, contentEl, {
      middleware,

      placement: `${_direction}${_alignment === 'center' ? '' : `-${_alignment}`}` as Placement
    })

    const { x, y, middlewareData, placement } = position

    setStyles(contentEl, { left: `${x}px`, top: `${y}px` })
    callbackOnPop && onPop?.(position)
    onAfterUpdate?.(position)

    if (middlewareData.arrow && arrowEl) {
      const { x: arrowX, y: arrowY } = middlewareData.arrow

      const arrowPlacement =
        arrowPlacementDict[placement.split('-')[0]! as keyof typeof arrowPlacementDict]
      const arrowRadius = arrowSize / 2

      setStyles(arrowEl, {
        width: size,
        height: size,
        // 先清空四方向，避免复用浮层翻转 placement 后残留旧轴向偏移；
        // floating-ui 返回的已是箭头边缘偏移（内部已扣过箭头尺寸），直接用
        right: '',
        bottom: '',
        left: arrowX != null ? `${arrowX}px` : '',
        top: arrowY != null ? `${arrowY}px` : '',
        [arrowPlacement]: `-${arrowRadius}px`
      })
    }
  }

  let scrollParents: HTMLElement[] = []

  // 面板内容尺寸变化时（如向上弹出的 select 搜索后面板变矮）需重新定位，
  // 否则 top 仍按初始高度计算，面板底部会离触发器越来越远
  useResizeObserver({ targets: contentRef, onResize: () => update() })

  function addScrollEvents() {
    if (!triggerRef.value) return
    if (onTriggerPositionChange) {
      scrollParents = getScrollParents(triggerRef.value)
      scrollParents.forEach((el) => {
        el.addEventListener('scroll', onTriggerPositionChange)
      })
    }
  }

  function removeScrollEvents() {
    if (onTriggerPositionChange) {
      scrollParents.forEach((el) => {
        el.removeEventListener('scroll', onTriggerPositionChange)
      })
    }

    scrollParents = []
  }

  function addResizeEvents() {
    onTriggerPositionChange && window.addEventListener('resize', onTriggerPositionChange)
  }

  function removeResizeEvents() {
    onTriggerPositionChange && window.removeEventListener('resize', onTriggerPositionChange)
  }

  watch(
    [contentRef, () => getMaybeRefValue(direction), () => getMaybeRefValue(alignment)],
    ([content]) => {
      if (content) {
        update(true)
        addScrollEvents()
        addResizeEvents()
        return
      }
      removeScrollEvents()
      removeResizeEvents()
    }
  )

  onBeforeUnmount(() => {
    removeScrollEvents()
    removeResizeEvents()
  })

  return { update, popperContainerId }
}
