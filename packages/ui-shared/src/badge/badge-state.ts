import type { BEM, BEMFactory } from '@veltra/utils'

import type { BadgeProps } from './types'

/** 圆点不展示数字；数字超过 max 时显示 `max+`。 */
export function resolveBadgeValue(props: Pick<BadgeProps, 'dot' | 'value' | 'max'>) {
  if (props.dot) return ''
  if (typeof props.value === 'number' && typeof props.max === 'number') {
    return props.value > props.max ? `${props.max}+` : props.value
  }
  return props.value
}

/** 角标节点类名。尺寸由调用方按各自回退规则算好再传入。 */
export function badgeSupClassList<Prefix extends 'u-' | 'um-'>(
  cls: BEM<'badge', Prefix>,
  bem: BEMFactory<Prefix>,
  props: Pick<BadgeProps, 'type' | 'dot'>,
  size: string
) {
  return [
    cls.e('sup'),
    props.type && cls.m('color-' + props.type),
    cls.m(size),
    bem.is('dot', props.dot)
  ]
}
