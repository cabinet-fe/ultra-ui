import { makeBEM } from '@veltra/utils'
import { describe, expect, it } from 'vite-plus/test'

import { buttonClassList, handleButtonClick } from '../button-state'

function clickEvent() {
  return {
    stopped: false,
    stopPropagation() {
      this.stopped = true
    }
  }
}

describe('buttonClassList', () => {
  it('按 BEM 前缀拼尺寸、语义色和状态类', () => {
    const bem = makeBEM('u-')
    const classes = buttonClassList(
      bem('button'),
      bem,
      { type: 'primary', circle: true, disabled: false, loading: true, plain: false, text: true },
      'large'
    )

    expect(classes).toEqual([
      'u-button',
      'u-button--large',
      'u-button--color-primary',
      'is-circle',
      '',
      'is-loading',
      '',
      'is-text'
    ])
  })

  it('不传 type 时不生成语义色修饰类', () => {
    const bem = makeBEM('um-')
    const classes = buttonClassList(bem('button'), bem, {}, 'default')

    expect(classes[0]).toBe('um-button')
    expect(classes[1]).toBe('um-button--default')
    expect(classes[2]).toBeUndefined()
  })
})

describe('handleButtonClick', () => {
  it('禁用或加载中阻止冒泡且不派发 click', () => {
    for (const state of [{ disabled: true }, { loading: true }]) {
      const event = clickEvent()
      let emitted = false

      handleButtonClick(event as unknown as MouseEvent, state, () => {
        emitted = true
      })

      expect(event.stopped).toBe(true)
      expect(emitted).toBe(false)
    }
  })

  it('propagate 为 false 时阻止冒泡，仍然派发 click', () => {
    const event = clickEvent()
    let emitted: MouseEvent | undefined

    handleButtonClick(event as unknown as MouseEvent, { propagate: false }, (click) => {
      emitted = click
    })

    expect(event.stopped).toBe(true)
    expect(emitted).toBe(event)
  })

  it('默认可冒泡，并派发同一次点击', () => {
    const event = clickEvent()
    let emitted: MouseEvent | undefined

    handleButtonClick(event as unknown as MouseEvent, { propagate: true }, (click) => {
      emitted = click
    })

    expect(event.stopped).toBe(false)
    expect(emitted).toBe(event)
  })
})
