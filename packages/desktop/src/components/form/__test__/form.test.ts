// @vitest-environment happy-dom

import { describe, expect, it, vi } from 'vite-plus/test'
import { createApp, defineComponent, h, nextTick, reactive, ref } from 'vue'

import { UFormItem } from '../../form-item'
import { UInput } from '../../input'
import { USelect } from '../../select'
import { UForm } from '../index'

const behaviorOptions = [
  { label: '事件', value: 'event' },
  { label: '接口', value: 'api' }
]

describe('UForm field events', () => {
  it('编程写入触发 field:update，不依赖用户操作', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const model = reactive({ behavior: 'event' })
    const updates: { field: string; value: unknown }[] = []

    const app = createApp({
      render() {
        return h(
          UForm,
          {
            model,
            'onField:update': (field: string, value: unknown) => {
              updates.push({ field, value })
            }
          },
          {
            default: () =>
              h(USelect, { field: 'behavior', label: '行为', options: behaviorOptions })
          }
        )
      }
    })

    app.mount(host)
    updates.length = 0

    model.behavior = 'api'
    await nextTick()

    expect(updates.some((item) => item.field === 'behavior' && item.value === 'api')).toBe(true)

    app.unmount()
    host.remove()
  })

  it('父级重渲染时动态 props 同步到插槽控件', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const model = reactive({ username: '' })
    const disabled = ref(false)
    const placeholder = ref('第一次')

    const app = createApp({
      render() {
        return h(
          UForm,
          { model },
          {
            default: () =>
              h(UInput, {
                field: 'username',
                label: '账号',
                disabled: disabled.value,
                placeholder: placeholder.value
              })
          }
        )
      }
    })

    app.mount(host)

    const input = () => host.querySelector('input')!
    expect(input().disabled).toBe(false)
    expect(input().placeholder).toBe('第一次')

    disabled.value = true
    placeholder.value = '第二次'
    await nextTick()

    expect(input().disabled).toBe(true)
    expect(input().placeholder).toBe('第二次')

    app.unmount()
    host.remove()
  })

  it('控件在任意容器和自定义组件内通过 field 接入表单', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const model = reactive({ user: { name: '' } })
    const formRef = ref<any>()

    const Fields = defineComponent({
      setup() {
        return () =>
          h('section', [
            h('div', [
              h(UInput, { field: 'user.name', label: '姓名', rules: { required: '姓名必填' } })
            ])
          ])
      }
    })

    const app = createApp({
      render() {
        return h(UForm, { ref: formRef, model }, { default: () => h(Fields) })
      }
    })

    app.mount(host)

    expect(host.querySelector('.u-form-item')).toBeTruthy()
    expect(await formRef.value.validate()).toBe(false)

    const input = host.querySelector('input')!
    input.value = 'Ada'
    input.dispatchEvent(new Event('input'))
    await nextTick()

    expect(model.user.name).toBe('Ada')
    expect(await formRef.value.validate()).toBe(true)

    app.unmount()
    host.remove()
  })
})

/** 用 setup 期间生成的 id 断言实例身份 */
let probeSeq = 0
const Probe = defineComponent({
  name: 'Probe',
  props: { field: String, label: String, modelValue: String },
  setup(props) {
    const id = `p${++probeSeq}`
    return () =>
      h('div', { class: 'probe', 'data-field': props.field, 'data-id': id }, [
        h('span', { class: 'probe-value' }, props.modelValue ?? '')
      ])
  }
})

describe('UForm slot identity', () => {
  it('带 key 的中间字段卸载后不复用相邻控件实例', async () => {
    probeSeq = 0
    const host = document.createElement('div')
    document.body.appendChild(host)

    const model = reactive({ a: 'A', b: 'B', c: 'C' })
    const showB = ref(true)

    const probeItem = (field: 'a' | 'b' | 'c', label: string) =>
      h(UFormItem, { key: field, field, label }, () =>
        h(Probe, {
          field,
          modelValue: model[field],
          'onUpdate:modelValue': (value: string) => {
            model[field] = value
          }
        })
      )

    const app = createApp({
      render() {
        return h(
          UForm,
          { model },
          {
            default: () => [
              probeItem('a', 'A'),
              showB.value ? probeItem('b', 'B') : null,
              probeItem('c', 'C')
            ]
          }
        )
      }
    })

    app.mount(host)

    const idOf = (field: string) =>
      host.querySelector(`[data-field="${field}"]`)?.getAttribute('data-id')

    const cId = idOf('c')
    expect(cId).toBe('p3')

    showB.value = false
    await nextTick()

    expect(host.querySelector('[data-field="b"]')).toBeNull()
    expect(idOf('c')).toBe(cId)
    expect(host.querySelector('[data-field="c"] .probe-value')!.textContent).toBe('C')

    app.unmount()
    host.remove()
  })

  it('重复 field 各自保有独立实例且只上报一次 field:update', async () => {
    probeSeq = 0
    const host = document.createElement('div')
    document.body.appendChild(host)

    const model = reactive({ name: '同名' })
    const updates: [string, unknown][] = []

    const probeItem = (key: string, label: string) =>
      h(UFormItem, { key, field: 'name', label }, () =>
        h(Probe, {
          field: 'name',
          modelValue: model.name,
          'onUpdate:modelValue': (value: string) => {
            model.name = value
          }
        })
      )

    const app = createApp({
      render() {
        return h(
          UForm,
          {
            model,
            'onField:update': (field: string, value: unknown) => updates.push([field, value])
          },
          { default: () => [probeItem('left', '左'), probeItem('right', '右')] }
        )
      }
    })

    app.mount(host)

    const probes = [...host.querySelectorAll('.probe')]
    expect(probes).toHaveLength(2)
    expect(probes[0]!.getAttribute('data-id')).toBe('p1')
    expect(probes[1]!.getAttribute('data-id')).toBe('p2')
    expect(probes[0]!.querySelector('.probe-value')!.textContent).toBe('同名')
    expect(probes[1]!.querySelector('.probe-value')!.textContent).toBe('同名')

    updates.length = 0
    model.name = '新名'
    await nextTick()

    expect(probes[0]!.querySelector('.probe-value')!.textContent).toBe('新名')
    expect(probes[1]!.querySelector('.probe-value')!.textContent).toBe('新名')
    expect(updates).toEqual([['name', '新名']])

    app.unmount()
    host.remove()
  })

  it('showModified 变更前副本不抢走编辑控件', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const model = reactive({ name: '新值' })
    const initialModel = { name: '旧值' }

    const app = createApp({
      render() {
        return h(
          UForm,
          { model, initialModel, showModified: true },
          { default: () => h(UInput, { field: 'name', label: '名称' }) }
        )
      }
    })

    app.mount(host)
    await nextTick()

    const live = host.querySelector('input') as HTMLInputElement | null
    expect(live).toBeTruthy()
    expect(live!.value).toBe('新值')
    expect(host.querySelector('.u-form__data-before')?.textContent).toContain('旧值')

    app.unmount()
    host.remove()
  })

  it('showModified 变更前副本不劫持编辑控件的模板 ref', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const model = reactive({ name: '旧值' })
    const initialModel = { name: '旧值' }
    const inputRef = ref<any>()

    const app = createApp({
      render() {
        return h(
          UForm,
          { model, initialModel, showModified: true },
          { default: () => h(UInput, { ref: inputRef, field: 'name', label: '名称' }) }
        )
      }
    })

    app.mount(host)
    await nextTick()
    expect(inputRef.value?.el).toBeTruthy()

    model.name = '新值'
    await nextTick()
    expect(inputRef.value?.el).toBeTruthy()

    model.name = '旧值'
    await nextTick()
    expect(inputRef.value?.el).toBeTruthy()

    app.unmount()
    host.remove()
  })
})

describe('UForm 校验与生命周期回归', () => {
  it('reset 后同 tick 手动调用 validate 正常执行校验', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const model = reactive({ username: '' })
    const formRef = ref<any>()

    const app = createApp({
      render() {
        return h(
          UForm,
          { ref: formRef, model },
          {
            default: () =>
              h(UInput, { field: 'username', label: '用户名', rules: { required: '必填' } })
          }
        )
      }
    })

    app.mount(host)
    model.username = 'alice'
    await nextTick()

    formRef.value.reset()
    expect(await formRef.value.validate()).toBe(false)

    app.unmount()
    host.remove()
  })

  it('clearValidate 作废在途异步 validator，旧结果不刷回错误', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    let resolveValidator!: (msg: string) => void
    const model = reactive({ username: 'alice' })
    const formRef = ref<any>()

    const app = createApp({
      render() {
        return h(
          UForm,
          { ref: formRef, model },
          {
            default: () =>
              h(UInput, {
                field: 'username',
                label: '用户名',
                rules: {
                  validator: () =>
                    new Promise<string>((resolve) => {
                      resolveValidator = resolve
                    })
                }
              })
          }
        )
      }
    })

    app.mount(host)
    const pending = formRef.value.validate()
    formRef.value.clearValidate()
    resolveValidator('用户名已存在')

    expect(await pending).toBe(true)
    await nextTick()
    expect(host.querySelector('.u-form-item__error-text')).toBeNull()

    app.unmount()
    host.remove()
  })

  it('span=0 隐藏字段与只读字段不阻塞 validate', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const model = reactive({ hidden: '', locked: '', open: '' })
    const formRef = ref<any>()

    const app = createApp({
      render() {
        return h(
          UForm,
          { ref: formRef, model, readonly: true },
          {
            default: () => [
              h(UInput, {
                field: 'hidden',
                label: '隐藏',
                span: 0,
                readonly: false,
                rules: { required: '隐藏必填' }
              }),
              h(UInput, { field: 'locked', label: '只读', rules: { required: '只读必填' } }),
              h(UInput, {
                field: 'open',
                label: '开放',
                readonly: false,
                rules: { required: '开放必填' }
              })
            ]
          }
        )
      }
    })

    app.mount(host)
    // hidden 与 locked 均跳过，仅 open 校验失败
    expect(await formRef.value.validate(['hidden', 'locked'])).toBe(true)
    expect(await formRef.value.validate()).toBe(false)

    model.open = 'ok'
    await nextTick()
    expect(await formRef.value.validate()).toBe(true)

    app.unmount()
    host.remove()
  })

  it('切换 model 或 field 后卸载字段，不再留下僵尸 watch', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const modelRef = ref(reactive({ a: '1' }))
    const show = ref(true)
    const updates: [string, unknown][] = []
    let validatorCalls = 0

    const app = createApp({
      render() {
        return h(
          UForm,
          {
            model: modelRef.value,
            'onField:update': (field: string, value: unknown) => updates.push([field, value])
          },
          {
            default: () =>
              show.value
                ? h(UInput, {
                    field: 'a',
                    label: 'A',
                    rules: {
                      validator: () => {
                        validatorCalls++
                      }
                    }
                  })
                : null
          }
        )
      }
    })

    app.mount(host)
    const model2 = reactive({ a: '2' })
    modelRef.value = model2
    await nextTick()

    show.value = false
    await nextTick()
    updates.length = 0
    validatorCalls = 0

    model2.a = '3'
    await nextTick()

    expect(updates).toEqual([])
    expect(validatorCalls).toBe(0)

    app.unmount()
    host.remove()
  })

  it('裸控件透传 labelWidth / labelPosition（含 kebab）与 size 到自动生成的表单项', () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const model = reactive({ a: '', b: '' })
    const app = createApp({
      render() {
        return h(
          UForm,
          { model, labelWidth: '100px', labelPosition: 'left', size: 'default' },
          {
            default: () => [
              h(UInput as any, { field: 'a', label: 'A', 'label-width': '180px', size: 'small' }),
              h(UInput as any, { field: 'b', label: 'B', 'label-position': 'top' })
            ]
          }
        )
      }
    })

    app.mount(host)
    const items = [...host.querySelectorAll<HTMLElement>('.u-form-item')]
    expect(items[0]!.classList.contains('u-form-item--small')).toBe(true)
    expect(items[0]!.querySelector<HTMLElement>('.u-form-item__label')!.style.width).toBe('180px')
    expect(items[1]!.classList.contains('is-label-top')).toBe(true)

    app.unmount()
    host.remove()
  })

  it('整表校验等待慢字段时，已通过字段变脏会返回 false', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    let resolveUser!: (msg?: string) => void
    let validatorCalls = 0
    const model = reactive({ name: 'alice', user: '' })
    const formRef = ref<any>()

    const app = createApp({
      render() {
        return h(
          UForm,
          { ref: formRef, model },
          {
            default: () => [
              h(UInput, { field: 'name', label: '姓名', rules: { required: '姓名必填' } }),
              h(UInput, {
                field: 'user',
                label: '用户',
                rules: {
                  validator: () => {
                    validatorCalls++
                    return new Promise<string | undefined>((resolve) => {
                      resolveUser = resolve
                    })
                  }
                }
              })
            ]
          }
        )
      }
    })

    app.mount(host)
    const pending = formRef.value.validate()
    expect(validatorCalls).toBe(1)

    model.name = ''
    await nextTick()
    resolveUser()

    expect(await pending).toBe(false)
    expect(host.querySelector('.u-form-item__error-text')?.textContent).toContain('姓名必填')

    app.unmount()
    host.remove()
  })

  it('切换 model 后旧异步结果不写回新记录，新记录校验正常', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    let resolveOld!: (msg: string) => void
    const modelRef = ref(reactive({ user: 'taken' }))
    const formRef = ref<any>()

    const app = createApp({
      render() {
        return h(
          UForm,
          { ref: formRef, model: modelRef.value },
          {
            default: () =>
              h(UInput, {
                field: 'user',
                label: '用户',
                rules: {
                  validator: (value: string) =>
                    value === 'taken'
                      ? new Promise<string>((resolve) => {
                          resolveOld = resolve
                        })
                      : Promise.resolve(undefined)
                }
              })
          }
        )
      }
    })

    app.mount(host)
    const pending = formRef.value.validate()

    modelRef.value = reactive({ user: 'fresh' })
    await nextTick()
    resolveOld('用户已存在')

    expect(await pending).toBe(false)
    await nextTick()
    expect(host.querySelector('.u-form-item__error-text')).toBeNull()
    expect(await formRef.value.validate()).toBe(true)

    app.unmount()
    host.remove()
  })

  it('按字段校验失败时只滚动被校验字段的错误', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)

    const model = reactive({ first: '', second: 'ok' })
    const formRef = ref<any>()
    const scrollSpy = vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockImplementation(() => {})

    const app = createApp({
      render() {
        return h(
          UForm,
          { ref: formRef, model },
          {
            default: () => [
              h(UInput, { field: 'first', label: '第一项', rules: { required: '第一项必填' } }),
              h(UInput, { field: 'second', label: '第二项', rules: { required: '第二项必填' } })
            ]
          }
        )
      }
    })

    app.mount(host)
    try {
      expect(await formRef.value.validate()).toBe(false)
      model.second = ''
      expect(await formRef.value.validate(['second'])).toBe(false)
      await nextTick()

      const target = scrollSpy.mock.contexts.at(-1) as HTMLElement
      expect(target.dataset.field).toBe('second')
    } finally {
      scrollSpy.mockRestore()
      app.unmount()
      host.remove()
    }
  })
})
