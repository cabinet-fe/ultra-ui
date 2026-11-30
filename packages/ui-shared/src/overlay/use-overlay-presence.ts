import { shallowRef, toValue, watch, type MaybeRefOrGetter } from 'vue'

export interface UseOverlayPresenceOptions {
  /**
   * 按当前可见值同时初始化遮罩和内容，且不立即跑打开副作用。
   * desktop dialog 初始打开不依赖进入过渡。
   */
  syncInitial?: boolean
  /** 变为打开时调用，先于遮罩点亮 */
  onOpen?: () => void
  /** 从打开变为关闭时调用，先于内容熄灭。初次就是关闭不会调用 */
  onClose?: () => void
  /** 遮罩退场完成、整条关闭链路结束时调用 */
  onClosed?: () => void
}

/**
 * 遮罩与内容分两段显隐：打开先点亮遮罩，进入后再点亮内容；
 * 关闭先熄灭内容，内容离场后再熄灭遮罩，遮罩退场完毕才算关闭。
 *
 * 关闭链路没走完就重新打开时把链路收住：弹层不会停在「visible 为 true 却已关掉」的状态，
 * 也不会多发出一次 closed。四个过渡钩子都由这里给出，调用方不要再自己处理。
 */
export function useOverlayPresence(
  visible: MaybeRefOrGetter<boolean>,
  options: UseOverlayPresenceOptions = {}
) {
  const syncInitial = options.syncInitial === true
  const opened = toValue(visible)
  const overlayVisible = shallowRef(syncInitial ? opened : false)
  const contentVisible = shallowRef(syncInitial ? opened : false)
  // 关闭链路是否在走：内容离场中，或内容已离场、遮罩离场中
  let closing = false

  watch(
    () => toValue(visible),
    (next) => {
      if (next) {
        // 打开副作用（层级、滚动锁）仍在位，不重复执行
        if (!closing) options.onOpen?.()
        // 遮罩还亮着说明内容正在离场：把内容点回来，否则会被上一轮离场带走；
        // 遮罩正在离场则只需重新点亮，进入后再点内容
        if (overlayVisible.value) contentVisible.value = true
        overlayVisible.value = true
        closing = false
        return
      }
      // 遮罩没亮（初次即为关闭）就没有发生从开到关
      if (!overlayVisible.value) return
      options.onClose?.()
      closing = contentVisible.value
      contentVisible.value = false
      // 内容还没点亮：没有内容离场来收尾遮罩，关闭动作自己收起，否则遮罩会一直留着
      if (!closing) overlayVisible.value = false
    },
    { immediate: !syncInitial }
  )

  function onOverlayEnter(): void {
    // 遮罩进场中就被关掉时，迟到的进场钩子不得再点亮内容
    if (overlayVisible.value) contentVisible.value = true
  }

  function onContentLeave(): void {
    // 重新打开后内容已点回来，旧内容元素迟到的离场不算数
    if (contentVisible.value) return
    overlayVisible.value = false
  }

  function onOverlayLeave(): void {
    // 重新打开后遮罩已点亮，旧遮罩元素迟到的离场不算数
    if (overlayVisible.value) return
    closing = false
    options.onClosed?.()
  }

  return { overlayVisible, contentVisible, onOverlayEnter, onContentLeave, onOverlayLeave }
}
