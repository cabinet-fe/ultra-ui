import { onScopeDispose, onWatcherCleanup, ref, watch } from 'vue'

export interface UseStickScrollOptions {
  /** 滚动控制器（UScroll 暴露实例等带 scrollTo 的对象） */
  getScroller: () => { scrollTo: (position: { y: number }) => void } | undefined
  /** 触底判定阈值（px）：距底小于该值视为已到底，恢复吸附 */
  bottomThreshold: number
  /**
   * 是否按滚动方向解除吸附。消息列表需要：流式内容增长引发的自动吸底 scroll 事件
   * 位置可能滞后（sh 已变大、y 仍是旧底部），只有「向上滚」才算用户离开底部的意图。
   * 区内滚动（思考块）内容不会在头部方向增长，可直接按位置判定，无需方向感知。
   */
  directionAware?: boolean
  /** 可选监听内容容器元素：通过 ResizeObserver 感知内容增高时自动吸底 */
  observeContent?: () => HTMLElement | undefined
}

type FrameHandle =
  | { kind: 'raf'; id: number }
  | { kind: 'timer'; id: ReturnType<typeof setTimeout> }

const UNSTICK_KEYS = new Set(['PageUp', 'ArrowUp', 'Home'])

function scheduleFrame(cb: () => void): FrameHandle {
  if (typeof requestAnimationFrame === 'function') {
    return { kind: 'raf', id: requestAnimationFrame(cb) }
  }
  return { kind: 'timer', id: setTimeout(cb, 16) }
}

function cancelFrame(handle: FrameHandle): void {
  if (handle.kind === 'raf' && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(handle.id)
    return
  }
  clearTimeout(handle.id)
}

/**
 * 「吸底滚动」共享内核：流式内容增长时保持贴底展示最新输出，
 * 用户主动上翻 / 拖拽 / 触摸 / 键盘上翻时立即取消吸附、回到底部后自动恢复。
 * 同帧内多次 scrollToBottomIfStuck 自动合并去重，仅排一次 rAF 滚动。
 */
export function useStickScroll(options: UseStickScrollOptions) {
  const { getScroller, bottomThreshold, directionAware = false, observeContent } = options

  /** 是否吸附底部 */
  const stuck = ref(true)
  /** 上一次滚动位置：directionAware 模式下用于识别向上滚 */
  let lastY = 0
  let scrollFrame: FrameHandle | null = null
  let pendingPromise: Promise<boolean> | null = null
  let pendingResolve: ((scrolled: boolean) => void) | null = null

  const cancelPendingScroll = () => {
    if (scrollFrame !== null) {
      cancelFrame(scrollFrame)
      scrollFrame = null
    }
    if (pendingResolve) {
      pendingResolve(false)
      pendingResolve = null
    }
    pendingPromise = null
  }

  /** scroll 事件处理：触底恢复吸附；非方向感知模式离底即解除，方向感知模式仅向上滚解除 */
  const handleScroll = (position: { y: number; sh: number; ch: number }) => {
    const { y, sh, ch } = position
    if (sh - ch - y < bottomThreshold) {
      stuck.value = true
    } else if (!directionAware || y < lastY) {
      stuck.value = false
    }
    lastY = y
  }

  /**
   * 用户向上滚动轮 = 明确的离开底部意图，立即取消吸附。
   * 避免滞后的自动吸底 scrollTo 把用户拉回底部。
   */
  const handleWheel = (e: WheelEvent) => {
    if (e.deltaY < 0) stuck.value = false
  }

  /** 指针按下（拖拽滚动条 / 划选正文）立即停止自动吸底，避免视图跳动 */
  const handlePointerDown = (e?: PointerEvent) => {
    if (e && typeof e.button === 'number' && e.button !== 0) return
    stuck.value = false
  }

  /** 触摸开始立即取消吸附，避免流式输出抢占手指滚动 */
  const handleTouchStart = () => {
    stuck.value = false
  }

  /** 键盘上翻键（PageUp / ArrowUp / Home）取消吸附 */
  const handleKeyDown = (e: KeyboardEvent) => {
    if (UNSTICK_KEYS.has(e.key)) stuck.value = false
  }

  /** 重置为初始吸底态（如切换会话或清空列表） */
  const reset = () => {
    cancelPendingScroll()
    stuck.value = true
    lastY = 0
  }

  /**
   * 吸附时滚到底部：同帧内多次调用共享单次 rAF，避免高频重复布局；
   * 帧回调执行前二次确认吸附状态，防止拉回已主动上翻的用户。
   */
  const scrollToBottomIfStuck = (): Promise<boolean> => {
    if (!stuck.value) return Promise.resolve(false)
    if (pendingPromise) return pendingPromise

    pendingPromise = new Promise<boolean>((resolve) => {
      pendingResolve = resolve
      scrollFrame = scheduleFrame(() => {
        scrollFrame = null
        pendingPromise = null
        pendingResolve = null
        if (!stuck.value) {
          resolve(false)
          return
        }
        getScroller()?.scrollTo({ y: Number.MAX_SAFE_INTEGER })
        resolve(true)
      })
    })

    return pendingPromise
  }

  if (observeContent) {
    watch(
      observeContent,
      (el) => {
        if (!el || typeof ResizeObserver === 'undefined') return
        let lastHeight = el.scrollHeight
        const ro = new ResizeObserver((entries) => {
          const rectHeight = entries[0]?.contentRect?.height
          const nextHeight = rectHeight && rectHeight > 0 ? rectHeight : el.scrollHeight
          if (nextHeight > lastHeight && stuck.value) {
            void scrollToBottomIfStuck()
          }
          lastHeight = nextHeight
        })
        ro.observe(el)
        onWatcherCleanup(() => ro.disconnect())
      },
      { immediate: true, flush: 'post' }
    )
  }

  onScopeDispose(cancelPendingScroll)

  return {
    stuck,
    handleScroll,
    handleWheel,
    handlePointerDown,
    handleTouchStart,
    handleKeyDown,
    reset,
    scrollToBottomIfStuck
  }
}
