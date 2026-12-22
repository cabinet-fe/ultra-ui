import { message as toast } from '@veltra/desktop'
import { onScopeDispose, ref, toValue, type MaybeRefOrGetter } from 'vue'

const DEFAULT_COPY_DURATION = 2000

export interface UseCopyFeedbackOptions {
  /** 复制成功状态持续时长（ms），默认 2000 */
  duration?: number
  /** 复制成功时是否弹出 toast 提示，默认 false（按钮 Check 动效本身即反馈；失败时始终提示） */
  toast?: boolean
}

function fallbackExecCommandCopy(text: string): boolean {
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.top = '-9999px'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  } finally {
    textarea.remove()
  }
  return ok
}

/**
 * 剪贴板复制与状态反馈（支持非 HTTPS 环境的 execCommand 降级），
 * 作用域销毁时自动清理定时器。
 */
export function useCopyFeedback(options?: MaybeRefOrGetter<UseCopyFeedbackOptions | undefined>) {
  const copied = ref(false)
  let copyTimer: ReturnType<typeof setTimeout> | undefined

  const copy = async (text: string): Promise<boolean> => {
    if (!text) return false
    const resolved = toValue(options)
    const duration = resolved?.duration ?? DEFAULT_COPY_DURATION
    const showSuccessToast = resolved?.toast ?? false

    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === 'function'
      ) {
        await navigator.clipboard.writeText(text)
      } else if (!fallbackExecCommandCopy(text)) {
        throw new Error('execCommand copy failed')
      }

      copied.value = true
      if (showSuccessToast) {
        toast.success('已复制到剪贴板')
      }
      clearTimeout(copyTimer)
      copyTimer = setTimeout(() => {
        copied.value = false
      }, duration)
      return true
    } catch {
      toast.error('复制失败，请检查浏览器权限')
      return false
    }
  }

  onScopeDispose(() => {
    clearTimeout(copyTimer)
  })

  return { copied, copy }
}
