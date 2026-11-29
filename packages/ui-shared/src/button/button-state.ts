import type { BEM, BEMFactory } from '@veltra/utils'

import type { ButtonProps } from './types'

type ButtonClassProps = Pick<
  ButtonProps,
  'type' | 'circle' | 'disabled' | 'loading' | 'plain' | 'text'
>

/** 两端按钮根节点类名。尺寸由调用方按各自回退规则算好再传入。 */
export function buttonClassList<Prefix extends 'u-' | 'um-'>(
  cls: BEM<'button', Prefix>,
  bem: BEMFactory<Prefix>,
  props: ButtonClassProps,
  size: string
) {
  return [
    cls.b,
    cls.m(size),
    props.type && cls.m('color-' + props.type),
    bem.is('circle', props.circle),
    bem.is('disabled', props.disabled),
    bem.is('loading', props.loading),
    bem.is('plain', props.plain),
    bem.is('text', props.text)
  ]
}

/** 禁用或加载中吞掉点击；`propagate: false` 时阻止冒泡但仍派发 click。 */
export function handleButtonClick(
  event: MouseEvent,
  state: Pick<ButtonProps, 'disabled' | 'loading' | 'propagate'>,
  emitClick: (event: MouseEvent) => void
) {
  if (state.disabled || state.loading) {
    event.stopPropagation()
    return
  }

  if (!state.propagate) event.stopPropagation()

  emitClick(event)
}
