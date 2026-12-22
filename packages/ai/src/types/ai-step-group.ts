import type { Component } from 'vue'

import type {
  ChatAssistantMessage,
  ChatReasoningPart,
  ChatTool,
  ChatToolCall,
  ChatToolMeta
} from '../chat/types'

/** 步骤项判别联合：一次思考过程或一次工具调用 */
export type AiStepItem =
  | {
      /** 唯一 key */
      key: string
      kind: 'reasoning'
      /** 思考片段 */
      part: ChatReasoningPart
      /** 所属助手消息 */
      message: ChatAssistantMessage
    }
  | {
      /** 唯一 key */
      key: string
      kind: 'tool'
      /** 工具调用对象 */
      toolCall: ChatToolCall
      /** 所属助手消息 */
      message: ChatAssistantMessage
    }

export interface AiStepGroupProps {
  /** 本段全部步骤列表 */
  steps: AiStepItem[]
  /** 是否流式进行中 */
  live?: boolean
  /** 段末终态（用于异常状态摘要着色） */
  endStatus?: 'error' | 'aborted'
  /** 工具定义或渲染元信息（支持数组或按名称索引的映射） */
  tools?: (ChatTool | ChatToolMeta)[] | Record<string, ChatTool | ChatToolMeta | undefined>
  /** 按工具名覆写图标 */
  toolIcons?: Record<string, Component>
  /** 自定义工具名到图标的匹配器 */
  toolIconMatcher?: (name: string) => Component | undefined
  /** 是否默认展开步骤列表 */
  defaultExpanded?: boolean
}

export interface AiStepGroupEmits {
  /** 响应指定工具调用的审批确认 */
  (e: 'respond', toolCallId: string, approved: boolean): void
  /** 打开右侧侧边面板聚焦指定工具调用 */
  (e: 'open-panel', toolCallId: string): void
}
