import { fieldKey } from '@veltra/utils'

import type { StepsBaseProps } from './types'

type BemBlock = {
  b: string
  m: (modifier: string) => string
  em: (element: string, modifier: string) => string
}

type StateClass = (name: string, condition?: boolean) => string

type StepList = {
  children: ArrayLike<{ scrollIntoView(options: ScrollIntoViewOptions): void } | undefined>
}

export interface StepsFieldAccess {
  read: (item: Record<string, any>, key: string) => any
  clamp: (index: number, last: number) => number
}

export interface StepsView {
  className: string[]
  labelKey: string
  currentIndex: number | undefined
}

/**
 * 步骤条类名、文案字段与当前下标。
 * BEM 前缀由调用方的 bem 实例决定。字段读取和越界夹紧由调用方提供，以保留两端差异。
 * direction / finishedStepType / labelKey / size 缺省为 horizontal / success / label / default。
 */
export function resolveStepsView(
  block: BemBlock,
  is: StateClass,
  props: StepsBaseProps,
  size: string | undefined,
  access: StepsFieldAccess
): StepsView {
  const direction = props.direction ?? 'horizontal'
  const finishedStepType = props.finishedStepType ?? 'success'
  const className: string[] = [
    block.b,
    is(direction),
    block.m(size ?? 'default'),
    is('align-center', props.alignCenter),
    block.em('finished', finishedStepType)
  ]
  if (props.currentStepType) className.push(block.em('current', props.currentStepType))

  return {
    className,
    labelKey: fieldKey(props.labelKey, 'label'),
    currentIndex: resolveCurrentIndex(props, access)
  }
}

/** 有 currentKey 时取该项上的键值，否则回传索引。 */
export function resolveStepCurrent(
  item: Record<string, any>,
  index: number,
  currentKey: string | undefined,
  read: StepsFieldAccess['read']
) {
  return currentKey ? read(item, currentKey) : index
}

/** 横向时把当前步滚入视野。纵向或没有当前下标时不滚动。滚动参数由调用方决定。 */
export function scrollCurrentStep(
  list: StepList | null | undefined,
  index: number | undefined,
  direction: string | undefined,
  options: ScrollIntoViewOptions
): void {
  if (index === undefined || direction === 'vertical') return
  list?.children[index]?.scrollIntoView(options)
}

function resolveCurrentIndex(props: StepsBaseProps, access: StepsFieldAccess): number | undefined {
  const { current, currentKey, items } = props
  if (current === undefined) return undefined

  if (currentKey) {
    const map = items.reduce<Record<string, number>>((acc, item, index) => {
      acc[access.read(item, currentKey)] = index
      return acc
    }, {})
    return map[current as string]
  }

  if (typeof current !== 'number') return undefined
  return access.clamp(current, items.length - 1)
}
