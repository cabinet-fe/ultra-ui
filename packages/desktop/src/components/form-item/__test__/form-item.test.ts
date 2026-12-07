// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick, reactive, ref } from 'vue'

import { UForm } from '../../form'
import { UInput } from '../../input'
import { USelect } from '../../select'
import { UFormItem } from '../index'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const behaviorOptions = [
  { label: '事件', value: 'event' },
  { label: '接口', value: 'api' }
]

async function openSelect(host: HTMLElement) {
  const input = host.querySelector('input')!
  input.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  await nextTick()
  await nextTick()
}

async function clickSelectOption(label: string) {
  const option = [...document.body.querySelectorAll<HTMLElement>('.u-select__option')].find(
    (el) => el.textContent === label
  )
  expect(option, `选项「${label}」应存在`).toBeTruthy()
  option!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await nextTick()
  await sleep(50)
}

describe('UFormItem change', () => {
  it('forwards Select change with option object', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const model = reactive({ behavior: 'event' })
    const itemChanges: unknown[][] = []

    const app = createApp({
      render() {
        return h(
          UForm,
          { model },
          {
            default: () =>
              h(
                UFormItem,
                {
                  field: 'behavior',
                  label: '行为',
                  onChange: (...args: unknown[]) => itemChanges.push(args)
                },
                {
                  default: () =>
                    h(USelect, {
                      modelValue: model.behavior,
                      'onUpdate:modelValue': (value: string) => {
                        model.behavior = value
                      },
                      options: behaviorOptions
                    })
                }
              )
          }
        )
      }
    })

    app.mount(host)

    await openSelect(host)
    await clickSelectOption('接口')

    expect(itemChanges).toHaveLength(1)
    expect(itemChanges[0]![0]).toEqual({ label: '接口', value: 'api' })

    app.unmount()
    host.remove()
  })

  it('显式 UFormItem 内控件的动态 props 随父级更新', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const model = reactive({ name: '' })
    const disabled = ref(false)

    const app = createApp({
      render() {
        return h(
          UForm,
          { model },
          {
            default: () =>
              h(
                UFormItem,
                { field: 'name', label: '姓名' },
                { default: () => h(UInput, { modelValue: model.name, disabled: disabled.value }) }
              )
          }
        )
      }
    })

    app.mount(host)

    const input = () => host.querySelector('input')!
    expect(input().disabled).toBe(false)

    disabled.value = true
    await nextTick()

    expect(input().disabled).toBe(true)

    app.unmount()
    host.remove()
  })
})

describe('UFormItem readonly class', () => {
  it('follows resolved readonly: inherited from form, opted out by readonly=false', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const formReadonly = ref(true)
    const model = reactive({ inherit: '', unlock: '', bare: '' })

    const app = createApp({
      render() {
        return h(
          UForm,
          { model, readonly: formReadonly.value },
          {
            default: () => [
              h(UFormItem, { field: 'inherit', label: '继承表单' }, { default: () => h(UInput) }),
              h(
                UFormItem,
                { field: 'unlock', label: '局部解锁', readonly: false },
                { default: () => h(UInput) }
              ),
              // 裸控件的 readonly 由 UForm 透传给它自动生成的表单项
              h(UInput, { field: 'bare', label: '裸控件', readonly: false })
            ]
          }
        )
      }
    })

    app.mount(host)

    const isReadonly = (index: number) =>
      host.querySelectorAll<HTMLElement>('.u-form-item')[index]!.classList.contains('is-readonly')

    expect(isReadonly(0)).toBe(true)
    expect(isReadonly(1)).toBe(false)
    expect(isReadonly(2)).toBe(false)

    formReadonly.value = false
    await nextTick()
    expect(isReadonly(0)).toBe(false)

    app.unmount()
    host.remove()
  })
})
