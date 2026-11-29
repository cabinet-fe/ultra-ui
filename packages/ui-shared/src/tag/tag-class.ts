import type { BEM, BEMFactory } from '@veltra/utils'

import type { TagProps } from './types'

/** 标签根节点类名。尺寸由调用方按表单 / 全局配置回退算好再传入。 */
export function tagClassList<Prefix extends 'u-' | 'um-'>(
  cls: BEM<'tag', Prefix>,
  bem: BEMFactory<Prefix>,
  props: Pick<TagProps, 'type' | 'round' | 'dark'>,
  size: string
) {
  return [
    cls.b,
    cls.m(size),
    props.type && cls.m('color-' + props.type),
    bem.is('round', props.round),
    bem.is('dark', props.dark)
  ]
}
