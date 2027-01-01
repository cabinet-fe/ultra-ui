// @vitest-environment happy-dom

import { describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, reactive, ref } from 'vue'

import { UCascade } from '../../cascade'
import { UCheckboxButton } from '../../checkbox'
import { UCheckboxGroup } from '../../checkbox-group'
import { UChipGroup } from '../../chip-group'
import { UMultiSelect } from '../../multi-select'
import { UMultiTreeSelect } from '../../multi-tree-select'
import { URadio } from '../../radio'
import { URate } from '../../rate'
import { USelect } from '../../select'
import { USwitch } from '../../switch'
import { UTreeSelect } from '../../tree-select'
import { UForm } from '../index'

const items = [
  { label: '甲', value: 0 },
  { label: '乙', value: 1 }
]

describe('UForm 选择控件', () => {
  it('跨容器继承整表只读，显式解锁后可以修改评分、单选与胶囊组', async () => {
    const model = reactive({ score: 2, radio: 0, chip: 0 })
    const editable = ref(false)
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp(() =>
      h(UForm, { model, readonly: true }, () => {
        const props = editable.value ? { readonly: false } : {}
        return h('section', [
          h(URate, { field: 'score', ...props }),
          h(URadio, { field: 'radio', value: 1, ...props }),
          h(UChipGroup, { field: 'chip', items, ...props })
        ])
      })
    )
    app.mount(host)
    try {
      const star = host.querySelector<HTMLElement>('.u-rate__item')!
      const radio = host.querySelector<HTMLInputElement>('.u-radio__native')!
      expect(radio.disabled).toBe(true)
      star.click()
      radio.click()
      expect(host.querySelector('.u-chip-group')).toBeNull()
      expect(host.textContent).toContain('甲')
      expect(model).toEqual({ score: 2, radio: 0, chip: 0 })

      editable.value = true
      await nextTick()
      expect(radio.disabled).toBe(false)
      star.click()
      radio.click()
      host.querySelectorAll<HTMLElement>('.u-chip')[1]!.click()
      await nextTick()
      expect(model).toEqual({ score: 1, radio: 1, chip: 1 })
    } finally {
      app.unmount()
      host.remove()
    }
  })

  it('复选组保留值 0，复选按钮继承 disabled 并在解锁时只上报最新值', async () => {
    const model = reactive({ ids: [0], enabled: false })
    const disabled = ref(true)
    const change = vi.fn()
    const host = document.createElement('div')
    const app = createApp(() =>
      h(UForm, { model, disabled: disabled.value }, () => [
        h(UCheckboxGroup, { field: 'ids', items }),
        h(UCheckboxButton, { field: 'enabled', onChange: change }, () => '启用')
      ])
    )
    app.mount(host)
    try {
      const box = host.querySelector<HTMLInputElement>('.u-checkbox__native')!
      const button = host.querySelector<HTMLElement>('.u-checkbox-button')!
      expect(box.checked).toBe(true)
      button.click()
      expect(model.enabled).toBe(false)
      expect(change).not.toHaveBeenCalled()
      disabled.value = false
      await nextTick()
      box.click()
      button.click()
      expect(model).toEqual({ ids: [], enabled: true })
      expect(change.mock.calls).toEqual([[true]])
    } finally {
      app.unmount()
    }
  })

  it('远程选项只请求一次，旧值使用模板和原始编码兜底，不触发 update:text', async () => {
    const model = reactive({ dept: 1 })
    const initialModel = reactive({ dept: 0 })
    const options = vi.fn(async () => items)
    const onText = vi.fn()
    const host = document.createElement('div')
    const app = createApp(() =>
      h(UForm, { model, initialModel, showModified: true }, () =>
        h(USelect, {
          field: 'dept',
          options,
          labelTemplate: '{label}/{value}',
          'onUpdate:text': onText
        })
      )
    )
    app.mount(host)
    try {
      await Promise.resolve()
      await nextTick()
      const preview = () => host.querySelector('.u-form__data-before')?.textContent
      expect(host.querySelector('input')?.value).toBe('乙/1')
      expect(preview()).toContain('甲/0')
      initialModel.dept = 7
      await nextTick()
      expect(preview()).toContain('7')
      expect(onText.mock.calls).toEqual([['乙/1']])
      expect(options).toHaveBeenCalledTimes(1)
    } finally {
      app.unmount()
    }
  })

  it('多选预览保留折叠上限，树与级联按原节点和路径展示，开关保留 false 文案', () => {
    const data = [{ label: '浙江', value: 'zj', children: [{ label: '杭州', value: 'hz' }] }]
    const initialModel = { ids: [0, 1], city: 'hz', region: 'zj/hz', enabled: false }
    const model = reactive({ ids: [], city: '', region: '', enabled: true })
    const group = { field: 'ids', readonlyVisibilityLimit: 1 }
    const host = document.createElement('div')
    const app = createApp(() =>
      h(UForm, { model, initialModel, showModified: true }, () => [
        h(UCheckboxGroup, { ...group, items }),
        h(UMultiSelect, { ...group, options: items }),
        h(UMultiTreeSelect, { ...group, data: items }),
        h(UTreeSelect, { field: 'city', data }),
        h(UCascade, { field: 'region', data }),
        h(USwitch, { field: 'enabled', inactiveText: '停用' })
      ])
    )
    app.mount(host)
    try {
      const previews = [...host.querySelectorAll('.u-form__data-before')]
      for (const el of previews.slice(0, 3)) {
        expect([...el.querySelectorAll('.u-tag')].map((tag) => tag.textContent)).toEqual([
          '甲',
          '+1'
        ])
      }
      expect(previews[3]?.textContent).toContain('杭州')
      expect(previews[4]?.textContent).toContain('浙江/杭州')
      expect(previews[5]?.textContent).toContain('停用')
    } finally {
      app.unmount()
    }
  })
})
