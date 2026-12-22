import { onScopeDispose, shallowRef, type ShallowRef, watch } from 'vue'

/** 流式合批默认帧周期（ms，对应 60Hz 单帧）；非浏览器环境 setTimeout 回退同步复用此值 */
export const STREAM_THROTTLE_MS = 16

type FrameHandle =
  | { kind: 'raf'; id: number }
  | { kind: 'timer'; id: ReturnType<typeof setTimeout> }

function scheduleFrame(cb: () => void): FrameHandle {
  if (typeof requestAnimationFrame === 'function') {
    return { kind: 'raf', id: requestAnimationFrame(cb) }
  }
  return { kind: 'timer', id: setTimeout(cb, STREAM_THROTTLE_MS) }
}

function cancelFrame(handle: FrameHandle): void {
  if (handle.kind === 'raf' && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(handle.id)
    return
  }
  clearTimeout(handle.id)
}

/**
 * 帧对齐流式合批器（leading + trailing）：
 * - active 为 true 时，首包立即同步（leading），同帧内后续更新合并，下一帧 100% 刷出尾值（trailing），永不丢尾部字符；
 * - active 为 false（流式结束 / 历史消息）或值为空时，取消挂起帧并立即同步最新值；
 * - 使用 shallowRef 避免无谓深层代理，并在 onScopeDispose 清理挂起帧。
 */
export function useStreamThrottle<T>(
  source: () => T,
  active: () => boolean
): Readonly<ShallowRef<T>> {
  const state = shallowRef<T>(source())
  let frameHandle: FrameHandle | null = null
  let pending = false
  let hasQueued = false
  let queuedValue = state.value

  const cancelScheduled = () => {
    if (frameHandle !== null) {
      cancelFrame(frameHandle)
      frameHandle = null
    }
    pending = false
    hasQueued = false
  }

  const flushFrame = () => {
    frameHandle = null
    if (hasQueued) {
      hasQueued = false
      state.value = queuedValue
      // 刷出尾帧后再保持一帧冷却窗口，确保高频流最多每帧提交一次
      frameHandle = scheduleFrame(flushFrame)
    } else {
      pending = false
    }
  }

  watch(
    [source, active],
    ([val, isActive]) => {
      if (!isActive || !val) {
        cancelScheduled()
        state.value = val
        return
      }
      if (!pending) {
        state.value = val
        pending = true
        hasQueued = false
        frameHandle = scheduleFrame(flushFrame)
        return
      }
      queuedValue = val
      hasQueued = true
    },
    { immediate: true }
  )

  onScopeDispose(cancelScheduled)

  return state
}
