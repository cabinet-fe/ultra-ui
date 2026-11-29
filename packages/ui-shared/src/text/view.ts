import { withUnit } from '@veltra/utils'
import type { CSSProperties } from 'vue'

import type { TextBaseProps } from './types'

type StateClass = (name: string, condition?: boolean) => string

export interface TextView {
  classList: string[]
  style: CSSProperties
}

/**
 * 文本根节点的类名与行内样式。BEM 前缀由调用方的 bem 实例决定（desktop `u-`，mobile `um-`）。
 * `as` 缺省为 content。deleted 与 underline 都写 textDecoration，underline 后写，同时开时覆盖删除线。
 */
export function resolveTextView(
  block: { b: string },
  is: StateClass,
  props: TextBaseProps
): TextView {
  const style: CSSProperties = { fontSize: withUnit(props.fontSize, 'px') }
  if (props.deleted) style.textDecoration = 'line-through'
  if (props.underline) style.textDecoration = 'underline'

  return {
    classList: [
      block.b,
      is(props.as ?? 'content'),
      is('bold', props.bold),
      is('italic', props.italic)
    ],
    style
  }
}
