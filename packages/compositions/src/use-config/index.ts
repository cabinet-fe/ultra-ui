import { isObj } from '@cat-kit/core'
import type { AiProviderConfig, ComponentSize } from '@veltra/utils'
import { reactive, readonly, watch } from 'vue'

interface State {
  /** 跨端全局：是否开启动画，机器老旧可以关闭动画来获得性能 */
  animation: boolean
  /** 跨端全局：组件默认尺寸档位（desktop / mobile 均生效） */
  size: ComponentSize
  /** 桌面端专用：表单默认标签宽度 */
  form: { labelWidth?: number | string }
  /** 桌面端专用：分页器默认每页条数及可选项 */
  paginator: { pageSize: number; pageSizeOptions: number[] }
  /** 跨端全局：AI 服务商全局兜底配置，与组件实例 prop 字段级合并 */
  ai: Partial<AiProviderConfig>
}

const state = reactive<State>({
  animation: true,
  size: 'default',
  form: { labelWidth: 100 },
  paginator: { pageSize: 40, pageSizeOptions: [40, 100, 200, 500, 1000] },
  ai: {}
})

export function setDocumentSize(size: ComponentSize, oldSize?: ComponentSize): void {
  if (typeof document === 'undefined') return
  if (oldSize) {
    document.documentElement.classList.remove(oldSize)
  }
  document.documentElement.classList.add(size)
}

let stopDocumentSizeSync: (() => void) | null = null

function ensureDocumentSizeSync(): void {
  if (stopDocumentSizeSync) return
  if (typeof document === 'undefined') return

  stopDocumentSizeSync = watch(
    () => state.size,
    (size, oldSize) => setDocumentSize(size, oldSize)
  )
}

function deepSet(original: Record<string, any>, extend: Record<string, any>) {
  Object.keys(extend).forEach((key) => {
    const val = original[key]
    const targetVal = extend[key]
    if (isObj(val)) {
      if (isObj(targetVal)) {
        deepSet(val, targetVal)
      } else {
        console.warn(`extend['${key}']应该是一个对象`)
      }
    } else {
      original[key] = targetVal
    }
  })
}

export function useConfig(): {
  config: Readonly<State>
  setConfig: (conf: Partial<State>) => void
} {
  ensureDocumentSizeSync()
  return {
    config: readonly(state) as Readonly<State>,
    setConfig(conf: Partial<State>) {
      deepSet(state, conf)
    }
  }
}
