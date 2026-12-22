import { nextTick, onScopeDispose, onWatcherCleanup, ref, watch } from 'vue'

export interface UseTurnNavigatorOptions {
  /** 滚动容器元素获取函数 */
  getContainer: () => HTMLElement | undefined
  /** 当前轮次 key 列表（按 DOM 顺序） */
  turnKeys: () => string[]
  /** 是否启用导航追踪（关闭时不建 IntersectionObserver） */
  enabled?: () => boolean
  /** 跳转前回调（如解除自动吸底） */
  onBeforeJump?: () => void
}

/**
 * 轮次视口高亮追踪与平滑跳转：
 * 基于 IntersectionObserver 跟踪当前进入视口的 `[data-turn]` 节点，
 * 彻底消除滚动 rAF 中的 `querySelectorAll + getBoundingClientRect` 强制回流。
 */
export function useTurnNavigator(options: UseTurnNavigatorOptions) {
  const { getContainer, turnKeys, enabled, onBeforeJump } = options

  const activeTurnKey = ref<string>()
  const scrollable = ref(false)

  const visibleKeys = new Set<string>()
  let observer: IntersectionObserver | null = null

  const disconnect = () => {
    observer?.disconnect()
    observer = null
    visibleKeys.clear()
  }

  const syncActiveFromVisible = () => {
    const keys = turnKeys()
    if (!keys.length) {
      activeTurnKey.value = undefined
      return
    }
    for (const key of keys) {
      if (visibleKeys.has(key)) {
        activeTurnKey.value = key
        return
      }
    }
    if (!activeTurnKey.value || !keys.includes(activeTurnKey.value)) {
      activeTurnKey.value = keys[0]
    }
  }

  const updateScrollable = (position?: { sh?: number; ch?: number }) => {
    const container = getContainer()
    const scrollHeight = position?.sh ?? container?.scrollHeight
    const clientHeight = position?.ch ?? container?.clientHeight
    // 尚未布局（高度为 0）时不下结论，避免首帧误判
    if (!scrollHeight || !clientHeight) return
    scrollable.value = scrollHeight - clientHeight > 8
  }

  watch(
    () => [enabled ? enabled() : true, getContainer(), turnKeys().join('\0')] as const,
    async ([isEnabled, container]) => {
      let cancelled = false
      onWatcherCleanup(() => {
        cancelled = true
        disconnect()
      })

      disconnect()
      if (!isEnabled || !container) {
        if (!turnKeys().length) activeTurnKey.value = undefined
        return
      }

      await nextTick()
      if (cancelled) return
      updateScrollable()

      const keys = turnKeys()
      if (!keys.length) {
        activeTurnKey.value = undefined
        return
      }

      if (typeof IntersectionObserver === 'undefined') {
        activeTurnKey.value = keys[0]
        return
      }

      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const key = (entry.target as HTMLElement).dataset.turn
            if (!key) continue
            if (entry.isIntersecting) visibleKeys.add(key)
            else visibleKeys.delete(key)
          }
          syncActiveFromVisible()
        },
        { root: container, rootMargin: '-24px 0px -60% 0px', threshold: 0 }
      )

      const nodes = container.querySelectorAll<HTMLElement>('[data-turn]')
      for (const node of nodes) {
        observer.observe(node)
      }

      if (!activeTurnKey.value || !keys.includes(activeTurnKey.value)) {
        activeTurnKey.value = keys[0]
      }
    },
    { immediate: true, flush: 'post' }
  )

  /**
   * 点击导航项：滚到该轮顶部并取消吸底，避免流式输出把用户拉回底部。
   * 直接算相对容器的偏移再 scrollTo——scrollIntoView 会连带滚动外层容器。
   */
  const jumpToTurn = (key: string) => {
    const container = getContainer()
    const target = container?.querySelector<HTMLElement>(`[data-turn="${CSS.escape(key)}"]`)
    if (!container || !target) return
    onBeforeJump?.()
    activeTurnKey.value = key
    const offset = target.getBoundingClientRect().top - container.getBoundingClientRect().top
    container.scrollTo({ top: container.scrollTop + offset, behavior: 'smooth' })
  }

  onScopeDispose(disconnect)

  return { activeTurnKey, scrollable, updateScrollable, jumpToTurn }
}
