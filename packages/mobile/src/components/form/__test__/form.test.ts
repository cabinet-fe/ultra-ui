// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, reactive, ref, type App, type VNodeChild } from 'vue'

import {
  UCascade,
  UCheckbox,
  UCheckboxGroup,
  UDatePicker,
  UForm,
  UFormItem,
  UInput,
  UMultiSelect,
  UNumberInput,
  UPasswordInput,
  URadio,
  URadioGroup,
  USegment,
  USelect,
  USwitch,
  UTextarea,
  UTimePicker,
  UTreeSelect,
  UUploader,
  type FormExposed,
  type FormProps
} from '../../../index'
import { setOverlayContainer } from '../../_internal/overlay-container'

const host = document.createElement('div')
let app: App

function mountForm(props: FormProps, fields: () => VNodeChild) {
  document.body.appendChild(host)
  setOverlayContainer(host)
  const form = ref<FormExposed>()
  const Fields = () => h('section', [fields()])
  app = createApp(() => h(UForm, { ...props, ref: form }, () => h(Fields)))
  app.mount(host)
  return form.value!
}

afterEach(() => {
  app.unmount()
  host.remove()
  setOverlayContainer(undefined)
})

const options = [
  { value: 'bj', label: '北京' },
  { value: 'sh', label: '上海' }
]

describe('移动端 UForm', () => {
  it('跨组件和容器绑定嵌套路径，保留输入属性、校验与重置', async () => {
    const model = reactive({ user: { name: '' }, note: '', count: 3 })
    const form = mountForm({ model, title: '收货信息', showModified: true }, () => [
      h(UInput, { field: 'user.name', label: '姓名', rules: { required: true }, maxlength: 8 }),
      h(UTextarea, { field: 'note', maxlength: 3 }),
      h(UNumberInput, { field: 'count', suffix: '件', precision: 1 })
    ])
    expect(host.querySelector('.um-form__title')?.textContent).toBe('收货信息')
    expect(host.querySelectorAll('.um-form-item')).toHaveLength(3)
    expect(await form.validate()).toBe(false)
    const name = host.querySelector('input')!
    expect(name.maxLength).toBe(8)
    name.value = '小明'
    name.dispatchEvent(new Event('input'))
    const note = host.querySelector('textarea')!
    note.value = '送货上门'
    note.dispatchEvent(new Event('input'))
    const count = host.querySelector<HTMLInputElement>('.um-number-input input')!
    count.focus()
    count.value = '8'
    count.dispatchEvent(new Event('input'))
    await nextTick()
    count.blur()
    await nextTick()
    expect(await form.validate()).toBe(true)
    expect(model).toEqual({ user: { name: '小明' }, note: '送货上', count: 8 })
    expect(host.textContent).toContain('3.0件')
    form.reset()
    await nextTick()
    expect(name.value).toBe('')
    expect(note.value).toBe('')
    expect(count.value).toBe('3.0')
    expect(host.querySelector('.um-form__data-before')).toBeNull()
  })

  it('弹层选中后显示历史标签，缺失选项退回原值，密码历史始终遮蔽', async () => {
    const model = reactive({ city: 'bj', date: '2026-01-20', time: '09:30:15', pwd: 'old' })
    const cities = ref(options)
    mountForm({ model, showModified: true }, () => [
      h(USelect, { field: 'city', options: cities.value }),
      h(UDatePicker, { field: 'date', format: 'yyyy/MM/dd' }),
      h(UTimePicker, { field: 'time', format: 'HH:mm', valueFormat: 'HH:mm:ss' }),
      h(UPasswordInput, { field: 'pwd' })
    ])
    host.querySelector<HTMLElement>('.um-select')!.click()
    await nextTick()
    host.querySelectorAll<HTMLElement>('.um-select__option')[1]!.click()
    expect(model.city).toBe('sh')
    Object.assign(model, { date: '2026-03-25', time: '10:40:00', pwd: 'new' })
    await nextTick()
    expect(host.querySelector('.um-select__value')?.textContent).toBe('上海')
    const previews = [...host.querySelectorAll('.um-form__data-before')]
    expect(previews.map((el) => el.textContent)).toEqual([
      '变更前：北京',
      '变更前：2026/01/20',
      '变更前：09:30',
      '变更前：●●●'
    ])
    expect(host.textContent).not.toContain('old')
    cities.value = options.slice(1)
    await nextTick()
    expect(previews[0]!.textContent).toContain('bj')
  })

  it('组合输入只向手写表单项转发一次外层 change，保留原参数类型', () => {
    const onChange = vi.fn()
    mountForm({}, () =>
      h(UFormItem, { onChange }, () => [
        h(UNumberInput, { modelValue: 2 }),
        h(UPasswordInput, { modelValue: 'abc' })
      ])
    )
    expect(host.querySelectorAll('.um-form-item')).toHaveLength(1)
    for (const input of host.querySelectorAll('input')) input.dispatchEvent(new Event('change'))
    expect(onChange.mock.calls).toEqual([[2], ['abc']])
  })

  it('整表只读阻止单选、复选与开关写入，局部解锁组合控件仍能编辑', async () => {
    const model = reactive({
      city: 'bj',
      checked: false,
      enabled: false,
      radio: '',
      tags: [],
      segment: 'bj'
    })
    mountForm({ model, readonly: true }, () => [
      h(URadio, { field: 'city', value: 'sh' }),
      h(UCheckbox, { field: 'checked' }),
      h(USwitch, { field: 'enabled' }),
      h(URadioGroup, { field: 'radio', readonly: false, items: options }),
      h(UCheckboxGroup, { field: 'tags', readonly: false, items: [{ label: '零', value: 0 }] }),
      h(USegment, { field: 'segment', readonly: false, items: options })
    ])
    for (const input of host.querySelectorAll('input')) input.click()
    host.querySelectorAll<HTMLElement>('.um-segment__item')[1]!.click()
    await nextTick()
    expect(model).toEqual({
      city: 'bj',
      checked: false,
      enabled: false,
      radio: 'sh',
      tags: [0],
      segment: 'sh'
    })
  })

  it('多选、树、级联与附件从原始数据生成预览，不挂载第二份控件', async () => {
    const model = reactive({
      cities: ['bj', 'gone'],
      tree: 'sh',
      path: 'bj/hd',
      files: [{ name: '申请.pdf', url: '/file' }]
    })
    const data = [{ value: 'bj', label: '北京', children: [{ value: 'hd', label: '海淀' }] }]
    mountForm({ model, showModified: true, modifiedLabel: '原值' }, () => [
      h(UMultiSelect, { field: 'cities', options }),
      h(UTreeSelect, { field: 'tree', data: options }),
      h(UCascade, { field: 'path', data }),
      h(UUploader, { field: 'files' })
    ])
    Object.assign(model, { cities: ['sh'], tree: 'bj', path: 'bj' })
    host.querySelector<HTMLButtonElement>('.um-uploader__remove')!.click()
    await nextTick()
    expect(model.files).toEqual([])
    const previews = [...host.querySelectorAll('.um-form__data-before')]
    expect(previews.map((el) => el.textContent)).toEqual([
      '原值北京、gone',
      '原值上海',
      '原值北京/海淀',
      '原值申请.pdf'
    ])
    expect(host.querySelectorAll('input[type="file"]')).toHaveLength(1)
  })
})
