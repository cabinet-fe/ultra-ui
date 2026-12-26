import type { DeconstructValue } from '@veltra/utils'
import type { Component, Ref } from 'vue'

import type { ChatTool, ChatToolCall, ChatToolCallStatus, ChatToolMeta } from '../chat/types'

/** 侧边面板标签项 */
export interface AiSidePanelTab {
  /** 标签唯一标识（工具面板场景下通常为 toolCall.id） */
  key: string
  /** 标签展示标题 */
  label: string
  /** 可选图标组件 */
  icon?: Component
  /** 可选工具状态（着色标签图标） */
  status?: ChatToolCallStatus
  /** 单个标签是否可关闭；缺省沿用面板 tabsClosable */
  closable?: boolean
}

export interface AiSidePanelProps {
  /** 当前聚焦的工具调用 */
  toolCall?: ChatToolCall
  /** 对应的工具定义或渲染元信息 */
  tool?: ChatTool | ChatToolMeta
  /** 按工具名覆写图标 */
  toolIcons?: Record<string, Component>
  /** 自定义工具名到图标的匹配器 */
  toolIconMatcher?: (name: string) => Component | undefined
  /** 自定义面板标题（优先级高于 tool.panelTitle；传入 tabs 时标题由标签栏承载） */
  title?: string
  /** 自定义面板图标（优先级高于 tool.icon / toolIcons） */
  icon?: Component
  /** 面板标签页列表；非空时在头部展示可切换的标签栏 */
  tabs?: readonly AiSidePanelTab[]
  /** 当前激活标签 key，支持 v-model:active-tab */
  activeTab?: string
  /** 标签是否可关闭（默认 true）；可被单个 tab.closable 覆写 */
  tabsClosable?: boolean
  /** 是否全屏展示，支持 v-model:fullscreen */
  fullscreen?: boolean
  /** 是否显示刷新按钮 */
  refreshable?: boolean
  /** 是否显示全屏切换按钮 */
  fullscreenable?: boolean
  /** 是否显示关闭按钮 */
  closable?: boolean
}

export interface AiSidePanelEmits {
  (e: 'update:fullscreen', fullscreen: boolean): void
  (e: 'update:activeTab', key: string): void
  /** 点击关闭单个标签页时触发 */
  (e: 'close-tab', key: string): void
  /** 点击刷新按钮时触发 */
  (e: 'refresh'): void
  /** 点击关闭按钮时触发 */
  (e: 'close'): void
}

export interface _AiSidePanelExposed {
  /** 当前全屏状态 */
  fullscreen: Ref<boolean>
  /** 触发面板内容刷新（重建内部渲染实例） */
  refresh: () => void
}

export type AiSidePanelExposed = DeconstructValue<_AiSidePanelExposed>
