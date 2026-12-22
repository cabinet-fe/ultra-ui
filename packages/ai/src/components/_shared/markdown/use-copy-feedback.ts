import { message as toast } from '@veltra/desktop'
import { onScopeDispose, ref } from 'vue'

const COPY_FEEDBACK_DURATION = 2000

/** 剪贴板复制与 2s 反馈状态，作用域销毁时自动清理定时器 */
export function useCopyFeedback() {
  const copied = ref(false)
  let copyTimer: ReturnType<typeof setTimeout> | undefined

  const copy = async (text: string) => {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      copied.value = true
      toast.success('已复制到剪贴板')
      clearTimeout(copyTimer)
      copyTimer = setTimeout(() => {
        copied.value = false
      }, COPY_FEEDBACK_DURATION)
    } catch {
      toast.error('复制失败，请检查浏览器权限')
    }
  }

  onScopeDispose(() => {
    clearTimeout(copyTimer)
  })

  return { copied, copy }
}
