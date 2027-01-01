// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick, ref, type Ref } from 'vue'

import USelect from '../select.vue'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function mountSelect(props: Record<string, unknown> = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const model = ref(props.modelValue)
  const options = ref(props.options) as Ref<unknown>
  const texts: (string | undefined)[] = []

  const app = createApp({
    render() {
      return h(USelect, {
        ...props,
        modelValue: model.value,
        options: options.value as any,
        'onUpdate:modelValue': (value: unknown) => {
          model.value = value
        },
        'onUpdate:text': (text?: string) => {
          texts.push(text)
        }
      })
    }
  })

  app.mount(host)

  return {
    host,
    model,
    options,
    texts,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

function queryOptions() {
  return [...document.body.querySelectorAll<HTMLElement>('.u-select__option')]
}

async function openDropdown(host: HTMLElement) {
  const input = host.querySelector('input')!
  // 与组件 capture 拦截一致：点击原生 input 打开面板并进入查询态
  input.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  await nextTick()
  await nextTick()
}

async function typeQuery(host: HTMLElement, text: string) {
  const input = host.querySelector('input')!
  input.focus()
  // 清空查询串（查询态下 model 绑定 queryString）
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

async function clickOption(option: HTMLElement) {
  option.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await nextTick()
  // 等待 dropdown 离开过渡完成（2 个 rAF + 50ms 兜底定时器）
  await sleep(120)
}

describe('USelect', () => {
  it('highlights the latest created option after consecutive creations', async () => {
    const { host, model, unmount } = mountSelect({
      filterable: true,
      creatable: true,
      options: [
        { label: '选项0', value: '0' },
        { label: '选项1', value: '1' }
      ]
    })

    try {
      await openDropdown(host)
      await typeQuery(host, '新A')
      expect(queryOptions().some((el) => el.textContent === '新A')).toBe(true)
      await clickOption(queryOptions().find((el) => el.textContent === '新A')!)
      expect(model.value).toBe('新A')

      await openDropdown(host)
      await typeQuery(host, '新B')
      expect(queryOptions().some((el) => el.textContent === '新B')).toBe(true)
      await clickOption(queryOptions().find((el) => el.textContent === '新B')!)
      expect(model.value).toBe('新B')
      expect(host.querySelector('input')!.value).toBe('新B')

      await openDropdown(host)
      const selected = queryOptions().filter((el) => el.classList.contains('is-selected'))
      expect(selected).toHaveLength(1)
      expect(selected[0]!.textContent).toBe('新B')
    } finally {
      unmount()
    }
  })

  it('keeps the filtered list while the panel is closing after a select', async () => {
    const { host, model, unmount } = mountSelect({
      filterable: true,
      options: [
        { label: '北京', value: 'beijing' },
        { label: '上海', value: 'shanghai' },
        { label: '广州', value: 'guangzhou' }
      ]
    })

    try {
      await openDropdown(host)
      await typeQuery(host, '上海')
      expect(queryOptions().map((el) => el.textContent)).toEqual(['上海'])

      queryOptions()[0]!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await nextTick()
      expect(model.value).toBe('shanghai')
      const closingOptions = queryOptions()
      expect(closingOptions.length).toBeGreaterThan(0)
      expect(closingOptions.map((el) => el.textContent)).toEqual(['上海'])

      // 动画兜底结束后面板卸载
      await sleep(150)
      expect(queryOptions()).toHaveLength(0)

      await openDropdown(host)
      expect(queryOptions()).toHaveLength(3)
    } finally {
      unmount()
    }
  })

  it('emits update:text with option label when modelValue echoes against options', async () => {
    const { host, texts, unmount } = mountSelect({
      modelValue: 'beijing',
      options: [
        { label: '北京（最新）', value: 'beijing' },
        { label: '上海（最新）', value: 'shanghai' }
      ]
    })

    try {
      await nextTick()
      expect(texts.at(-1)).toBe('北京（最新）')
      expect(host.querySelector('input')!.value).toBe('北京（最新）')
    } finally {
      unmount()
    }
  })

  it('falls back to text when modelValue matches no option', async () => {
    const { host, texts, unmount } = mountSelect({
      modelValue: 'removed',
      text: '已删除的选项',
      options: [
        { label: '北京', value: 'beijing' },
        { label: '上海', value: 'shanghai' }
      ]
    })

    try {
      await nextTick()
      await nextTick()
      expect(host.querySelector('input')!.value).toBe('已删除的选项')

      // 未命中且传了 text 兜底：不发送 update:text，父级 text 即事实来源
      expect(texts).toHaveLength(0)
    } finally {
      unmount()
    }
  })

  it('emits update:text undefined when unmatched echo has no text fallback', async () => {
    const { host, model, texts, unmount } = mountSelect({
      modelValue: 'beijing',
      options: [
        { label: '北京', value: 'beijing' },
        { label: '上海', value: 'shanghai' }
      ]
    })

    try {
      await nextTick()
      expect(texts.at(-1)).toBe('北京')

      model.value = 'removed'
      await nextTick()
      await nextTick()
      expect(texts.at(-1)).toBeUndefined()
      expect(host.querySelector('input')!.value).toBe('removed')
    } finally {
      unmount()
    }
  })

  it('does not emit update:text in readonly', async () => {
    const { host, texts, unmount } = mountSelect({
      modelValue: 'beijing',
      readonly: true,
      options: [
        { label: '北京', value: 'beijing' },
        { label: '上海', value: 'shanghai' }
      ]
    })

    try {
      await nextTick()
      await nextTick()
      expect(texts).toHaveLength(0)
      expect(host.textContent).toContain('北京')
    } finally {
      unmount()
    }
  })

  it('emits update:text on user select and clear', async () => {
    const { host, model, texts, unmount } = mountSelect({
      filterable: true,
      options: [
        { label: '北京', value: 'beijing' },
        { label: '上海', value: 'shanghai' }
      ]
    })

    try {
      await openDropdown(host)
      await clickOption(queryOptions().find((el) => el.textContent === '上海')!)
      expect(model.value).toBe('shanghai')
      expect(texts.at(-1)).toBe('上海')

      model.value = undefined
      await nextTick()
      await nextTick()
      expect(texts.at(-1)).toBeUndefined()
      expect(host.querySelector('input')!.value).toBe('')
    } finally {
      unmount()
    }
  })

  it('emits update:text after async options arrive for an existing modelValue', async () => {
    const { host, options, texts, unmount } = mountSelect({ modelValue: 'shanghai', options: [] })

    try {
      await nextTick()
      expect(texts).toHaveLength(0)
      expect(host.querySelector('input')!.value).toBe('shanghai')

      options.value = [
        { label: '北京（最新）', value: 'beijing' },
        { label: '上海（最新）', value: 'shanghai' }
      ]
      await nextTick()
      await nextTick()

      expect(texts.at(-1)).toBe('上海（最新）')
      expect(host.querySelector('input')!.value).toBe('上海（最新）')
    } finally {
      unmount()
    }
  })

  it('loads options from a remote function with loading state', async () => {
    let resolveRemote!: (options: Record<string, any>[]) => void
    const calls: string[] = []
    const { host, unmount } = mountSelect({
      options: (qs: string) => {
        calls.push(qs)
        return new Promise((resolve) => {
          resolveRemote = resolve
        })
      }
    })

    try {
      // 挂载即以空串调用一次
      expect(calls).toEqual([''])

      await openDropdown(host)
      expect(document.body.querySelector('.u-select__loading')).toBeTruthy()
      expect(queryOptions()).toHaveLength(0)

      resolveRemote([{ label: '远程A', value: 'a' }])
      await sleep(50)
      expect(document.body.querySelector('.u-select__loading')).toBeFalsy()
      expect(queryOptions().map((el) => el.textContent)).toEqual(['远程A'])
    } finally {
      unmount()
    }
  })

  it('queries the remote function on input', async () => {
    const calls: string[] = []
    const { host, unmount } = mountSelect({
      options: (qs: string) => {
        calls.push(qs)
        return Promise.resolve(
          qs ? [{ label: '上海', value: 'shanghai' }] : [{ label: '北京', value: 'beijing' }]
        )
      }
    })

    try {
      await openDropdown(host)
      await typeQuery(host, '上海')
      expect(calls).toEqual(['', '上海'])
      expect(queryOptions().map((el) => el.textContent)).toEqual(['上海'])
    } finally {
      unmount()
    }
  })

  it('discards stale remote responses when a newer query resolves first', async () => {
    const pending: ((options: Record<string, any>[]) => void)[] = []
    const { host, unmount } = mountSelect({
      options: (qs: string) =>
        new Promise((resolve) => {
          pending.push(resolve)
        })
    })

    try {
      await openDropdown(host)
      await typeQuery(host, '北')
      expect(pending).toHaveLength(2)

      pending[1]!([{ label: '北京', value: 'beijing' }])
      await sleep(20)
      expect(queryOptions().map((el) => el.textContent)).toEqual(['北京'])

      pending[0]!([{ label: '旧数据', value: 'old' }])
      await sleep(20)
      expect(queryOptions().map((el) => el.textContent)).toEqual(['北京'])
    } finally {
      unmount()
    }
  })
})

describe('USelect nested option keys', () => {
  it('writes nested valueKey when clicking an option', async () => {
    const { host, model, unmount } = mountSelect({
      filterable: true,
      labelKey: 'info.name',
      valueKey: 'meta.id',
      options: [
        { info: { name: '北京' }, meta: { id: 'bj' } },
        { info: { name: '上海' }, meta: { id: 'sh' } }
      ]
    })

    try {
      await openDropdown(host)
      await clickOption(queryOptions().find((el) => el.textContent === '上海')!)
      expect(model.value).toBe('sh')
      expect(host.querySelector('input')!.value).toBe('上海')
    } finally {
      unmount()
    }
  })

  it('echoes and filters options with nested labelKey/valueKey', async () => {
    const { host, texts, unmount } = mountSelect({
      filterable: true,
      modelValue: 'sh',
      labelKey: 'info.name',
      valueKey: 'meta.id',
      options: [
        { info: { name: '北京' }, meta: { id: 'bj' } },
        { info: { name: '上海' }, meta: { id: 'sh' } }
      ]
    })

    try {
      await nextTick()
      expect(host.querySelector('input')!.value).toBe('上海')
      expect(texts.at(-1)).toBe('上海')

      await openDropdown(host)
      expect(queryOptions().map((el) => el.textContent)).toEqual(['北京', '上海'])

      await typeQuery(host, '北')
      expect(queryOptions().map((el) => el.textContent)).toEqual(['北京'])
    } finally {
      unmount()
    }
  })
})

describe('USelect labelTemplate', () => {
  const templateOptions = [
    { label: '启用', code: 'ENABLED', value: 'enabled' },
    { label: '禁用', value: 'disabled' }
  ]

  it('renders the template in options and echo, falling back to label when fields are missing', async () => {
    const { host, model, texts, unmount } = mountSelect({
      modelValue: 'enabled',
      labelTemplate: '{label}（{code}）',
      options: templateOptions
    })

    try {
      await nextTick()
      // 未配置 labelKey：展示与 update:text 均为模板渲染结果（模板即标签）
      expect(host.querySelector('input')!.value).toBe('启用（ENABLED）')
      expect(texts.at(-1)).toBe('启用（ENABLED）')

      await openDropdown(host)
      expect(queryOptions().map((el) => el.textContent)).toEqual(['启用（ENABLED）', '禁用'])

      await clickOption(queryOptions().find((el) => el.textContent === '禁用')!)
      expect(model.value).toBe('disabled')
      expect(host.querySelector('input')!.value).toBe('禁用')
      expect(texts.at(-1)).toBe('禁用')

      await openDropdown(host)
      await clickOption(queryOptions().find((el) => el.textContent === '启用（ENABLED）')!)
      expect(model.value).toBe('enabled')
      expect(host.querySelector('input')!.value).toBe('启用（ENABLED）')
      expect(texts.at(-1)).toBe('启用（ENABLED）')
    } finally {
      unmount()
    }
  })

  it('emits the raw labelKey value when labelKey is explicitly configured', async () => {
    const { host, texts, unmount } = mountSelect({
      modelValue: 'enabled',
      labelKey: 'label',
      labelTemplate: '{label}（{code}）',
      options: templateOptions
    })

    try {
      await nextTick()
      expect(host.querySelector('input')!.value).toBe('启用（ENABLED）')
      expect(texts.at(-1)).toBe('启用')
    } finally {
      unmount()
    }
  })

  it('matches filter queries against the rendered template result', async () => {
    const { host, unmount } = mountSelect({
      filterable: true,
      labelTemplate: '{label}（{code}）',
      options: templateOptions
    })

    try {
      await openDropdown(host)
      await typeQuery(host, 'ENABLED')
      expect(queryOptions().map((el) => el.textContent)).toEqual(['启用（ENABLED）'])

      await typeQuery(host, '启用')
      expect(queryOptions().map((el) => el.textContent)).toEqual(['启用（ENABLED）'])
    } finally {
      unmount()
    }
  })

  it('renders created temp options via the same fallback', async () => {
    const { host, model, unmount } = mountSelect({
      filterable: true,
      creatable: true,
      labelTemplate: '{label}（{code}）',
      options: templateOptions
    })

    try {
      await openDropdown(host)
      await typeQuery(host, '新选项')
      // 临时选项缺 code 字段：回退纯文本，而不是「新选项（）」
      expect(queryOptions().some((el) => el.textContent === '新选项')).toBe(true)
      await clickOption(queryOptions().find((el) => el.textContent === '新选项')!)
      expect(model.value).toBe('新选项')
      expect(host.querySelector('input')!.value).toBe('新选项')
    } finally {
      unmount()
    }
  })
})
