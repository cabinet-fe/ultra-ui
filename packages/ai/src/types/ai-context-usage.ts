import type { ChatTokenUsage } from '../chat/types'
import type { AiPopoverPlacement } from './common'

export interface AiContextUsageProps extends AiPopoverPlacement {
  /** 会话累计 token 用量 */
  usage?: ChatTokenUsage | null
  /** 最近一次单次请求的 token 用量 */
  lastRequestUsage?: ChatTokenUsage | null
  /** 当前模型的上下文窗口上限（token） */
  contextWindow?: number
  /** 是否展示缓存命中 / 未命中等明细项 */
  detail?: boolean
}
