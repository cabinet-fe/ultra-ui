import type { ChatModel, ChatReasoningLevel } from '../providers'
import type { AiPopoverPlacement } from './common'

export interface AiModelPickerProps extends AiPopoverPlacement {
  /** 可选模型列表（ChatModelOption 结构兼容 ChatModel） */
  models: ChatModel[]
  /** 当前选中的模型 id，支持 v-model */
  modelValue?: string
  /** 当前选中的推理等级，支持 v-model:reasoning-level */
  reasoningLevel?: string
  /** 未选择模型时的占位文案 */
  placeholder?: string
  /** 是否禁用 */
  disabled?: boolean
}

export interface AiModelPickerEmits {
  (e: 'update:modelValue', value: string): void
  /** 切换选中模型时触发 */
  (e: 'change', value: string, model: ChatModel): void
  (e: 'update:reasoningLevel', value: string | undefined): void
  /** 切换推理等级时触发 */
  (e: 'reasoningChange', value: string, level: ChatReasoningLevel): void
}
