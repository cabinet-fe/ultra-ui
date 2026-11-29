import { makeBEM } from '@veltra/utils'
import { describe, expect, it, vi } from 'vite-plus/test'

import {
  resolveStepCurrent,
  resolveStepsView,
  scrollCurrentStep,
  type StepsFieldAccess
} from './state'

const access: StepsFieldAccess = {
  read: (item, key) => item[key],
  clamp: (index, last) => Math.min(Math.max(index, 0), last)
}

describe('resolveStepsView', () => {
  it('缺省方向、尺寸、完成色和文案字段', () => {
    const bem = makeBEM('u-')
    const view = resolveStepsView(bem('steps'), bem.is, { items: [] }, undefined, access)

    expect(view.className).toEqual([
      'u-steps',
      'is-horizontal',
      'u-steps--default',
      '',
      'u-steps__finished--success'
    ])
    expect(view.labelKey).toBe('label')
    expect(view.currentIndex).toBeUndefined()
  })

  it('按调用方前缀拼方向、尺寸、对齐和当前/完成色', () => {
    const bem = makeBEM('um-')
    const view = resolveStepsView(
      bem('steps'),
      bem.is,
      {
        items: [],
        direction: 'vertical',
        alignCenter: true,
        currentStepType: 'warning',
        finishedStepType: 'danger',
        labelKey: 'name'
      },
      'large',
      access
    )

    expect(view.className).toEqual([
      'um-steps',
      'is-vertical',
      'um-steps--large',
      'is-align-center',
      'um-steps__finished--danger',
      'um-steps__current--warning'
    ])
    expect(view.labelKey).toBe('name')
  })

  it('无 currentKey 时按索引夹紧；非数字 current 没有下标', () => {
    const bem = makeBEM('u-')
    const block = bem('steps')
    const items = [{}, {}]

    expect(
      resolveStepsView(block, bem.is, { items, current: 5 }, 'default', access).currentIndex
    ).toBe(1)
    expect(
      resolveStepsView(block, bem.is, { items, current: -3 }, 'default', access).currentIndex
    ).toBe(0)
    expect(
      resolveStepsView(block, bem.is, { items: [{}, {}, {}], current: 2 }, 'default', {
        ...access,
        clamp: () => 0
      }).currentIndex
    ).toBe(0)
    expect(
      resolveStepsView(block, bem.is, { items, current: 'x' }, 'default', access).currentIndex
    ).toBe(undefined)
  })

  it('currentKey 用调用方的字段读取定位，不走夹紧', () => {
    const bem = makeBEM('u-')
    const items = [{ id: 'a' }, { id: 'b' }]
    const read = vi.fn((item: Record<string, any>, key: string) => item[key])

    const hit = resolveStepsView(
      bem('steps'),
      bem.is,
      { items, current: 'b', currentKey: 'id' },
      'default',
      { ...access, read }
    )
    expect(hit.currentIndex).toBe(1)
    expect(read).toHaveBeenCalledWith(items[0], 'id')

    const miss = resolveStepsView(
      bem('steps'),
      bem.is,
      { items, current: 'z', currentKey: 'id' },
      'default',
      access
    )
    expect(miss.currentIndex).toBeUndefined()
  })
})

describe('resolveStepCurrent', () => {
  it('有 currentKey 时读字段，否则回传索引', () => {
    const read = vi.fn(() => 'step-b')

    expect(resolveStepCurrent({ id: 'step-b' }, 1, 'id', read)).toBe('step-b')
    expect(read).toHaveBeenCalledWith({ id: 'step-b' }, 'id')
    expect(resolveStepCurrent({ id: 'step-b' }, 1, undefined, read)).toBe(1)
  })
})

describe('scrollCurrentStep', () => {
  it('横向滚动当前步，纵向或没有下标时不滚动', () => {
    const step = { scrollIntoView: vi.fn() }
    const list = { children: [step] }
    const options: ScrollIntoViewOptions = { behavior: 'smooth', block: 'center' }

    scrollCurrentStep(list, 0, 'horizontal', options)
    expect(step.scrollIntoView).toHaveBeenCalledTimes(1)
    expect(step.scrollIntoView).toHaveBeenCalledWith(options)

    scrollCurrentStep(list, 0, 'vertical', {
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center'
    })
    scrollCurrentStep(list, undefined, 'horizontal', options)
    scrollCurrentStep(undefined, 0, undefined, options)
    scrollCurrentStep({ children: [] }, 0, 'horizontal', options)
    expect(step.scrollIntoView).toHaveBeenCalledTimes(1)
  })
})
