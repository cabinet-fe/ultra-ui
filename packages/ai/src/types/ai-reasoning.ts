export interface AiReasoningProps {
  /** 思考过程文本 */
  content: string
  /** 是否仍在思考中（流式未闭合） */
  thinking?: boolean
  /** 思考耗时（ms，由数据层持久化） */
  durationMs?: number
  /** 是否默认展开 */
  defaultExpanded?: boolean
}
