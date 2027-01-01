// @vitest-environment happy-dom

import { describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, reactive } from 'vue'

import { UInput } from '..'
import { UDatePicker } from '../../date-picker'
import { UDateRangePicker } from '../../date-range-picker'
import { UForm } from '../../form'
import { UFormItem } from '../../form-item'
import { UGroupInput } from '../../group-input'
import { UNumberInput } from '../../number-input'
import { UNumberRangeInput } from '../../number-range-input'
import { UPasswordInput } from '../../password-input'
import { UTextarea } from '../../textarea'
import { UTimePicker } from '../../time-picker'

describe('表单输入控件', () => {
  it('按各控件格式预览旧值，密码预览始终遮蔽', async () => {
    const host = document.createElement('div')
    const initialModel = {
      text: '旧值',
      secret: 'secret',
      password: 'abcdef',
      price: 1234,
      range: [0, 5],
      date: '20240430',
      dates: ['20240701', '20240731'],
      time: '08:15:20'
    }
    const app = createApp({
      render: () =>
        h(UForm, { model: {}, initialModel, showModified: true, modifiedLabel: '' }, () => [
          h(UInput, { field: 'text', prefix: '「', suffix: '」' }),
          h(UInput, { field: 'secret', type: 'password' }),
          h(UPasswordInput, { field: 'password' }),
          h(UNumberInput, { field: 'price', multiple: 100, suffix: '元' }),
          h(UNumberRangeInput, { field: 'range', separator: '至' }),
          h(UDatePicker, { field: 'date', valueFormat: 'yyyyMMdd', format: 'yyyy/MM/dd' }),
          h(UDateRangePicker, { field: 'dates', valueFormat: 'yyyyMMdd', format: 'MM-dd' }),
          h(UTimePicker, { field: 'time', valueFormat: 'HH:mm:ss', format: 'HH:mm' })
        ])
    })
    app.mount(host)
    try {
      host.querySelector<HTMLElement>('.u-password-input__visibility-toggle')!.click()
      await nextTick()
      const previews = host.querySelectorAll('.u-form__data-before')
      expect(Array.from(previews, (el) => el.textContent?.trim())).toEqual([
        '「旧值」',
        '●●●●●●',
        '●●●●●●',
        '12.34元',
        '0 至 5',
        '2024/04/30',
        '07-01 至 07-31',
        '08:15'
      ])
      expect(host.querySelector('.u-form__data-before input')).toBeNull()
    } finally {
      app.unmount()
    }
  })

  it('组合控件只向手写 UFormItem 提交一次最终 change', async () => {
    const host = document.createElement('div')
    const onChange = vi.fn()
    const app = createApp({
      render: () =>
        h(UFormItem, { onChange }, () =>
          h('div', [
            h(UNumberRangeInput, { modelValue: [2, 8] }),
            h(UPasswordInput, { modelValue: 'secret' })
          ])
        )
    })
    app.mount(host)
    try {
      const inputs = host.querySelectorAll('input')
      inputs[0]!.value = '5'
      inputs[0]!.dispatchEvent(new Event('input'))
      await nextTick()
      inputs[0]!.dispatchEvent(new Event('change'))
      inputs[2]!.dispatchEvent(new Event('change'))
      expect(onChange.mock.calls).toEqual([[[5, 8]], ['secret']])
    } finally {
      app.unmount()
    }
  })

  it('分组输入增删行直接更新数组，保留未删除行的输入框', async () => {
    const host = document.createElement('div')
    const model = reactive({ rows: [{ name: '甲' }, { name: '乙' }] })
    const app = createApp({
      render: () =>
        h(UForm, { model }, () =>
          h(
            UGroupInput,
            { field: 'rows' },
            {
              default: ({ item }: { item: { name: string } }) =>
                h(UInput, { modelValue: item.name })
            }
          )
        )
    })
    app.mount(host)
    try {
      const second = host.querySelectorAll('input')[1]
      const buttons = () =>
        host.querySelectorAll<HTMLButtonElement>('.u-group-input__actions button')
      buttons()[0]!.click()
      await nextTick()
      expect(model.rows).toEqual([{ name: '乙' }])
      expect(host.querySelector('input')).toBe(second)
      buttons()[1]!.click()
      await nextTick()
      expect(model.rows).toEqual([{ name: '乙' }, {}])
      expect(host.querySelectorAll('.u-form-item')).toHaveLength(1)
    } finally {
      app.unmount()
    }
  })

  it('多行输入按 maxlength 截断后只写入一次', async () => {
    const host = document.createElement('div')
    const model = reactive({ note: '' })
    const onUpdate = vi.fn()
    const app = createApp({
      render: () =>
        h(UForm, { model }, () =>
          h(UTextarea, { field: 'note', maxlength: 3, 'onUpdate:modelValue': onUpdate })
        )
    })
    app.mount(host)
    try {
      const textarea = host.querySelector('textarea')!
      textarea.value = 'abcdef'
      textarea.dispatchEvent(new Event('input'))
      await nextTick()
      expect(model.note).toBe('abc')
      expect(onUpdate.mock.calls).toEqual([['abc']])
    } finally {
      app.unmount()
    }
  })
})
