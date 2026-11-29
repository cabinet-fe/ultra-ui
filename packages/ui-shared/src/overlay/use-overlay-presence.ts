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
}

/**
 * 遮罩与内容分两段显隐：打开先点亮遮罩，进入后再点亮内容；
 * 关闭先熄灭内容，内容离场后再熄灭遮罩。
 */
export function useOverlayPresence(
  visible: MaybeRefOrGetter<boolean>,
  options: UseOverlayPresenceOptions = {}
) {
  const syncInitial = options.syncInitial === true
  const opened = toValue(visible)
  const overlayVisible = shallowRef(syncInitial ? opened : false)
  const contentVisible = shallowRef(syncInitial ? opened : false)

  watch(
    () => toValue(visible),
    (next, prev) => {
      if (next) {
        options.onOpen?.()
        overlayVisible.value = true
        return
      }
      // immediate 初次即为关闭时 prev 为空，没有发生从开到关
      if (prev !== undefined) options.onClose?.()
      contentVisible.value = false
    },
    { immediate: !syncInitial }
  )

  function onOverlayEnter(): void {
    contentVisible.value = true
  }

  function onContentLeave(): void {
    overlayVisible.value = false
  }

  return { overlayVisible, contentVisible, onOverlayEnter, onContentLeave }
}
