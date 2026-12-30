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

  it('UFormItem 向下透传 disabled / readonly / size，且组合对象字段深层变更触发重校验', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const model = reactive({ range: { min: 10, max: 5 }, locked: 'v', unlock: 'v' })
    const formRef = ref<any>()
    const updates: [string, unknown][] = []

    const app = createApp({
      render() {
        return h(
          UForm,
          {
            ref: formRef,
            model,
            readonly: true,
            'onField:update': (field: string, value: unknown) => updates.push([field, value])
          },
          {
            default: () => [
              h(
                UFormItem,
                {
                  field: 'range',
                  label: '区间',
                  readonly: false,
                  rules: {
                    validator: (v: { min: number; max: number }) =>
                      v.min > v.max ? '最小不能大于最大' : ''
                  }
                },
                { default: () => h(UInput, { modelValue: String(model.range.min) }) }
              ),
              h(
                UFormItem,
                {
                  field: 'locked',
                  label: '禁用项',
                  readonly: false,
                  disabled: true,
                  size: 'small'
                },
                { default: () => h(UInput, { modelValue: model.locked }) }
              ),
              h(
                UFormItem,
                { field: 'unlock', label: '解锁项', readonly: false },
                { default: () => h(UInput, { modelValue: model.unlock }) }
              )
            ]
          }
        )
      }
    })

    app.mount(host)

    // 1. 组合对象字段先校验失败，再修改嵌套属性 min 自动重校验清除错误
    expect(await formRef.value.validate(['range'])).toBe(false)
    await nextTick()
    expect(host.querySelector('.u-form-item')!.classList.contains('is-error')).toBe(true)
    expect(host.querySelector('.u-form-item__error-text')?.textContent?.trim()).toBe(
      '最小不能大于最大'
    )

    model.range.min = 1
    // watch 触发异步 validateField，等微任务与 DOM 更新完成
    await new Promise((resolve) => setTimeout(resolve, 0))
    await nextTick()
    expect(host.querySelector('.u-form-item')!.classList.contains('is-error')).toBe(false)
    expect(updates.some(([field]) => field === 'range')).toBe(true)

    // 2. UFormItem 的 disabled / size / readonly=false 透传到内部 UInput
    const inputs = [...host.querySelectorAll<HTMLInputElement>('input')]
    expect(inputs).toHaveLength(3)
    expect(inputs[1]!.disabled).toBe(true)
    expect(inputs[1]!.closest('.u-input')!.classList.contains('u-input--small')).toBe(true)
    expect(inputs[2]!.disabled).toBe(false)

    app.unmount()
    host.remove()
  })
})
