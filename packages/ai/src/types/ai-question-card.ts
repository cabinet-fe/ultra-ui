import type { AskQuestionAnswer, AskQuestionItem } from '../tools'

export interface AiQuestionCardProps {
  /** 提问稳定标识（用于区分不同提问实例，避免父级重算清草稿） */
  questionKey?: string
  /** 待回答的问题列表 */
  questions: AskQuestionItem[]
  /** 已提交的回答摘要；有值时展示只读摘要而非交互表单 */
  answers?: AskQuestionAnswer[]
  /** 错误提示文案 */
  error?: string
}

export interface AiQuestionCardEmits {
  /** 提交问答结果 */
  (e: 'submit', answers: AskQuestionAnswer[]): void
}
