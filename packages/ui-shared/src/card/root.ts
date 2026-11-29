import { withUnit } from '@veltra/utils'

export interface CardRootInput {
  size: string
  integrate?: boolean
  width?: string | number
}

export interface CardRootView {
  classList: string[]
  style: { width: string | undefined }
}

type CardBlock = { b: string; m: (modifier: string) => string }

type StateClass = (name: string, condition?: boolean) => string

/**
 * 卡片根节点的类名与宽度。BEM 前缀由调用方的 bem 实例决定（desktop `u-`，mobile `um-`）。
 */
export function resolveCardRoot(
  block: CardBlock,
  is: StateClass,
  input: CardRootInput
): CardRootView {
  return {
    classList: [block.b, block.m(input.size), is('integrate', input.integrate)],
    style: { width: withUnit(input.width, 'px') }
  }
}
