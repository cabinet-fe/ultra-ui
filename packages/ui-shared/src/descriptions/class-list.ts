import type { ComponentSize } from '@veltra/utils'

import type { DescriptionsBaseProps } from './types'

type StateClass = (name: string, condition?: boolean) => string

/**
 * 描述列表根节点类名。BEM 前缀由调用方的 bem 实例决定（desktop `u-`，mobile `um-`）。
 * layout / size 缺省为 horizontal / default。size 由调用方解析（desktop 可能来自全局回退）。
 */
export function resolveDescriptionsClassList(
  block: { b: string; m: (modifier: string) => string },
  is: StateClass,
  props: Pick<DescriptionsBaseProps, 'layout' | 'border'>,
  size?: ComponentSize
): string[] {
  return [
    block.b,
    block.m(props.layout ?? 'horizontal'),
    block.m(size ?? 'default'),
    is('bordered', !!props.border)
  ]
}
