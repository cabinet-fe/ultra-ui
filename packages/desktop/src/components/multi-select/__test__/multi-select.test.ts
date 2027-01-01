// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick, ref, type Ref } from 'vue'

import UMultiSelect from '../multi-select.vue'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function mountMultiSelect(props: Record<string, unknown> = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const model = ref(props.modelValue ?? []) as Ref<any[]>
  const options = ref(props.options)

  const app = createApp({
    render() {
      return h(UMultiSelect, {
        ...props,
        modelValue: model.value,
        options: options.value as any,
        'onUpdate:modelValue': (value: any[]) => {
          model.value = value
        }
      })
    }
  })

  app.mount(host)

  return {
    host,
    model,
    options,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

async function openDropdown(host: HTMLElement) {
  const trigger = host.querySelector('.u-multi-select') as HTMLElement
  trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  for (let attempt = 0; attempt < 20; attempt++) {
    await nextTick()
    await sleep(25)
    if (queryOptions().length > 0) return
  }
}

function queryOptions() {
  return [...document.body.querySelectorAll<HTMLElement>('.u-multi-select__option')]
}

function queryTags(host: HTMLElement) {
  return [...host.querySelectorAll<HTMLElement>('.u-tag')]
}

async function clickOption(option: HTMLElement) {
  option.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await nextTick()
  await sleep(50)
}

async function typeQuery(host: HTMLElement, text: string) {
  const input = host.querySelector<HTMLInputElement>('.u-multi-select__input')!
  input.focus()
  input.value = ''
  input.dispatchEvent(
    new InputEvent('input', { bubbles: true, data: '', inputType: 'deleteContentBackward' })
  )
  await nextTick()

  input.value = text
  input.dispatchEvent(
    new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' })
  )
  await nextTick()
  // 本地过滤防抖 200ms
  await sleep(250)
}

describe('UMultiSelect labelTemplate', () => {
  const templateOptions = [
    { label: '启用', code: 'ENABLED', value: 'enabled' },
    { label: '禁用', value: 'disabled' }
  ]

  it('renders tags and panel options with the template, falling back to label', async () => {
    const { host, model, unmount } = mountMultiSelect({
      modelValue: ['enabled'],
      labelTemplate: '{label}（{code}）',
      options: templateOptions
    })

    try {
      await nextTick()
      expect(queryTags(host).map((el) => el.textContent)).toEqual(['启用（ENABLED）'])

      await openDropdown(host)
      expect(queryOptions().map((el) => el.textContent)).toEqual(['启用（ENABLED）', '禁用'])

      await clickOption(queryOptions().find((el) => el.textContent === '禁用')!)
      expect(model.value).toEqual(['enabled', 'disabled'])
      expect(queryTags(host).map((el) => el.textContent)).toEqual(['启用（ENABLED）', '禁用'])
    } finally {
      unmount()
    }
  })

  it('matches filter queries against the rendered template result', async () => {
    const { host, unmount } = mountMultiSelect({
      filterable: true,
      labelTemplate: '{label}（{code}）',
      options: templateOptions
    })

    try {
      await openDropdown(host)
      await typeQuery(host, 'ENABLED')
      expect(queryOptions().map((el) => el.textContent)).toEqual(['启用（ENABLED）'])

      await typeQuery(host, '禁用')
      expect(queryOptions().map((el) => el.textContent)).toEqual(['禁用'])
    } finally {
      unmount()
    }
  })
})

describe('UMultiSelect created options', () => {
  const options = [
    { label: '北京', value: 'beijing' },
    { label: '上海', value: 'shanghai' }
  ]

  it('writes model immediately when checking a temp option and removes created option when unchecking', async () => {
    const { host, model, unmount } = mountMultiSelect({
      filterable: true,
      creatable: true,
      options
    })

    try {
      await openDropdown(host)
      await typeQuery(host, '新A')
      expect(queryOptions().map((el) => el.textContent)).toEqual(['新A'])

      await clickOption(queryOptions()[0]!)
      // desktop 多选即时写回，勾选临时项后立即转正并进入选中值
      expect(model.value).toEqual(['新A'])
      expect(queryTags(host).map((el) => el.textContent)).toEqual(['新A'])
      expect(queryOptions().map((el) => el.textContent)).toEqual(['新A', '北京', '上海'])

      // 取消勾选同时移除创建项
      await clickOption(queryOptions()[0]!)
      expect(model.value).toEqual([])
      expect(queryTags(host)).toEqual([])
      expect(queryOptions().map((el) => el.textContent)).toEqual(['北京', '上海'])
    } finally {
      unmount()
    }
  })
})

describe('UMultiSelect nested option keys', () => {
  it('indexes options and writes nested valueKey', async () => {
    const { host, model, unmount } = mountMultiSelect({
      modelValue: ['sh'],
      labelKey: 'info.name',
      valueKey: 'meta.id',
      options: [
        { info: { name: '北京' }, meta: { id: 'bj' } },
        { info: { name: '上海' }, meta: { id: 'sh' } }
      ]
    })

    try {
      await nextTick()
      expect(queryTags(host).map((el) => el.textContent?.trim())).toEqual(['上海'])

      await openDropdown(host)
      expect(queryOptions().map((el) => el.textContent?.trim())).toEqual(['北京', '上海'])

      await clickOption(queryOptions().find((el) => el.textContent?.trim() === '北京')!)
      expect(model.value).toEqual(['sh', 'bj'])
    } finally {
      unmount()
    }
  })
})

describe('UMultiSelect dropdown opening', () => {
  const options = [
    { label: '启用', code: 'ENABLED', value: 'enabled' },
    { label: '禁用', value: 'disabled' }
  ]

  it('does not open the panel when the filter input is focused programmatically', async () => {
    const { host, unmount } = mountMultiSelect({ filterable: true, options })

    try {
      const input = host.querySelector<HTMLInputElement>('.u-multi-select__input')!
      expect(input).toBeTruthy()

      // 模态弹框打开时会把焦点移入面板内第一个可聚焦元素（即本输入框），不应连带展开面板
      input.dispatchEvent(new FocusEvent('focus'))
      for (let attempt = 0; attempt < 6; attempt++) {
        await nextTick()
        await sleep(25)
      }
      expect(queryOptions().length).toBe(0)
    } finally {
      unmount()
    }
  })

  it('opens the panel when typing into the filter input', async () => {
    const { host, unmount } = mountMultiSelect({ filterable: true, options })

    try {
      const input = host.querySelector<HTMLInputElement>('.u-multi-select__input')!
      input.value = '启'
      input.dispatchEvent(
        new InputEvent('input', { bubbles: true, data: '启', inputType: 'insertText' })
      )

      for (let attempt = 0; attempt < 20; attempt++) {
        await nextTick()
        await sleep(25)
        if (queryOptions().length > 0) break
      }
      expect(queryOptions().map((el) => el.textContent)).toEqual(['启用'])
    } finally {
      unmount()
    }
  })
})
