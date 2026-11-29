import type {
  RadioGroupBaseEmits,
  RadioGroupBaseProps
} from '@veltra/ui-shared/radio-group/types.ts'

/** 单选框组组件属性（移动端列表行式：选项纵向排列占满整行，选中标记在行右侧） */
export interface RadioGroupProps extends RadioGroupBaseProps {
  /** 选项行间细分隔线。默认 false */
  divider?: boolean
}

export interface RadioGroupEmits extends RadioGroupBaseEmits {}
