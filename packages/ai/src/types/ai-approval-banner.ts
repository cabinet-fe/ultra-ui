import type { ChatApprovalInteraction } from '../chat/types'

export interface AiApprovalBannerProps {
  /** 待审批交互列表 */
  interactions?: ChatApprovalInteraction[]
  /** 待审批请求列表（interactions 别名） */
  approvals?: ChatApprovalInteraction[]
  /** 正在提交审批响应的交互 id 集合 */
  loadingIds?: Set<string> | string[]
  /** 是否仅展示未绑定 callId 的审批项，默认 true */
  filterUnlinked?: boolean
}

export interface AiApprovalBannerEmits {
  /** 响应审批请求 */
  (e: 'respond', id: string, approved: boolean): void
}
