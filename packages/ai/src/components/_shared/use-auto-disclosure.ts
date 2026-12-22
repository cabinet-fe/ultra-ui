import { ref, watch, type Ref } from 'vue'

export interface UseAutoDisclosureOptions {
  /** 外部状态驱动的自动展开目标 */
  autoExpanded: () => boolean
  /** 初始默认展开态（缺省取 autoExpanded()） */
  defaultExpanded?: boolean
  /** 重置键：变更时清空用户手动接管标记并重新同步 autoExpanded */
  resetKey?: () => string | number | undefined
}

export interface UseAutoDisclosureReturn {
  expanded: Ref<boolean>
  userToggled: Ref<boolean>
  toggle: () => void
  setExpanded: (v: boolean) => void
}

/**
 * 自动展开 + 用户手动接管 + resetKey 复位统一内核，
 * 供 ai-step-group / ai-tool-call / ai-reasoning / ai-job-bar 复用。
 */
export function useAutoDisclosure(options: UseAutoDisclosureOptions): UseAutoDisclosureReturn {
  const { autoExpanded, defaultExpanded, resetKey } = options

  const userToggled = ref(false)
  const expanded = ref(defaultExpanded ?? autoExpanded())

  watch(
    () => [resetKey?.(), autoExpanded()] as const,
    ([nextKey, nextAuto], old) => {
      const keyChanged = old !== undefined && nextKey !== old[0]
      if (keyChanged) {
        userToggled.value = false
        expanded.value = nextAuto
        return
      }
      if (!userToggled.value) {
        expanded.value = nextAuto
      }
    }
  )

  const setExpanded = (v: boolean) => {
    userToggled.value = true
    expanded.value = v
  }

  const toggle = () => {
    setExpanded(!expanded.value)
  }

  return { expanded, userToggled, toggle, setExpanded }
}
