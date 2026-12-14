import { isDragState, state as dndState } from '@veltra/compositions'
import type { BEM } from '@veltra/utils'
import type { InjectionKey } from 'vue'

import type { KanbanProps } from '../../types'

/** 看板列拖拽分组：列容器配置与拖拽态归属判定共用 */
export const KANBAN_GROUP = 'u-kanban'

/** 当前看板拖拽态；同页其它 useDnD 列表的拖拽返回 null */
export function currentKanbanDrag() {
  if (!isDragState(dndState)) return null
  return dndState.initialParent?.data?.config?.group === KANBAN_GROUP ? dndState : null
}

const dragStartedSubscribers = new Set<() => void>()
const dragEndedSubscribers = new Set<() => void>()

// 拖拽库的 emitter 没有退订接口，全局只在模块级订阅一次，看板实例按需增删自身回调
dndState.on('dragStarted', () => {
  if (!currentKanbanDrag()) return
  for (const notify of dragStartedSubscribers) notify()
})

dndState.on('dragEnded', () => {
  for (const notify of dragEndedSubscribers) notify()
})

/** 订阅看板拖拽开始，返回退订函数 */
export function onKanbanDragStarted(callback: () => void): () => void {
  dragStartedSubscribers.add(callback)
  return () => {
    dragStartedSubscribers.delete(callback)
  }
}

/** 订阅看板拖拽结束，返回退订函数 */
export function onKanbanDragEnded(callback: () => void): () => void {
  dragEndedSubscribers.add(callback)
  return () => {
    dragEndedSubscribers.delete(callback)
  }
}

/** 看板上下文：主组件向列子组件注入 */
export interface KanbanContext {
  kanbanProps: KanbanProps
  cls: BEM<'kanban'>
  /** 某列卡片重排写回（getter 数据源 onReorder 链路），items 为该列最新完整卡片数组 */
  reorderColumn: (columnKey: string, items: Record<string, any>[]) => void
  /** 拖拽操作结束通知（一次操作只通知一次，主组件据此 emit change） */
  notifyChange: () => void
}

export const KanbanDIKey: InjectionKey<KanbanContext> = Symbol('KanbanDIKey')
