import type { ChatReasoningLevel } from '../providers'
import type { AiPopoverPlacement } from './common'

export interface AiReasoningPickerProps extends AiPopoverPlacement {
  /** 可选推理等级列表 */
  levels: ChatReasoningLevel[]
  /** 当前选中的推理等级值，支持 v-model */
  modelValue?: string
  /** 未选择时的占位文案 */
  placeholder?: string
  /** 是否禁用 */
  disabled?: boolean
}

export interface AiReasoningPickerEmits {
  (e: 'update:modelValue', value: string): void
  /** 切换选中推理等级时触发 */
  (e: 'change', value: string, level: ChatReasoningLevel): void
}
