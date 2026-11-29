import type { SegmentBaseProps } from '@veltra/ui-shared/segment/types.ts'
import type { DeconstructValue } from '@veltra/utils'

export type { SegmentEmits, SegmentItem } from '@veltra/ui-shared/segment/types.ts'

export interface SegmentProps extends SegmentBaseProps {}

export interface _SegmentExposed {}

/** 分段单选组件暴露的属性和方法(组件外部使用, 引用的值会被自动解构) */
export type SegmentExposed = DeconstructValue<_SegmentExposed>
