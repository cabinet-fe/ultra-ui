import { readonly, shallowRef, type ShallowRef } from 'vue'

const glassEnabledRef: ShallowRef<boolean> = shallowRef(true)

/** 全局毛玻璃开关状态（只读响应式引用） */
export const glassEnabled: Readonly<ShallowRef<boolean>> = readonly(glassEnabledRef)

/** 读取当前全局毛玻璃开关状态 */
export function isGlobalGlassEnabled(): boolean {
  return glassEnabledRef.value
}

/** 更新全局毛玻璃开关状态（供 loadTheme 内部调用） */
export function setGlassEnabled(enabled: boolean): void {
  glassEnabledRef.value = enabled
}
