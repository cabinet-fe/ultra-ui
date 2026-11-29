import type { TreeSelectDataLoader } from './types'

/** 与两端远程搜索防抖间隔一致 */
export const TREE_SELECT_REMOTE_DEBOUNCE = 200

export function isTreeSelectLoader(data: unknown): data is TreeSelectDataLoader {
  return typeof data === 'function'
}

export function treeSelectFilterable(filterable: boolean | undefined, data: unknown) {
  return !!filterable || isTreeSelectLoader(data)
}

/**
 * 远程搜索序号。后发请求使先发请求过期；查询词变化的响应也不采纳。
 */
export function createRemoteTreeLoader() {
  let seq = 0
  return {
    start() {
      seq += 1
      return seq
    },
    isCurrent(id: number) {
      return id === seq
    },
    accept(
      id: number,
      query: string,
      currentQuery: string,
      data: Record<string, any>[] | undefined | null
    ): Record<string, any>[] | undefined {
      if (id !== seq || query !== currentQuery) return undefined
      return data ?? []
    }
  }
}

export type TreeSelectLabelUpdate =
  | { type: 'hold' }
  | { type: 'clear' }
  | { type: 'fallback' }
  | { type: 'set'; label: string; text?: string }

/**
 * 由 modelValue 与查找结果决定文案怎么更新。
 * desktop 在数据未就绪时 hold，保留已有文案；mobile 不 hold，按未命中处理。
 */
export function resolveTreeSelectLabelUpdate(options: {
  modelValue: string | number | null | undefined
  dataEmpty: boolean
  holdWhenDataEmpty: boolean
  matched?: { label?: string; text?: string }
  fallbackText?: string
}): TreeSelectLabelUpdate {
  const { modelValue, dataEmpty, holdWhenDataEmpty, matched, fallbackText } = options
  const empty = modelValue === undefined || modelValue === null || modelValue === ''
  if (empty) return { type: 'clear' }
  if (dataEmpty && holdWhenDataEmpty) return { type: 'hold' }
  if (matched && matched.label !== undefined)
    return { type: 'set', label: matched.label, text: matched.text }
  if (fallbackText) return { type: 'fallback' }
  return { type: 'clear' }
}
