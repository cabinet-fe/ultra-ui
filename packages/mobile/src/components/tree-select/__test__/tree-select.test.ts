// @vitest-environment happy-dom

import { FORM_EMPTY_CONTENT } from '@veltra/utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, reactive, ref, type App } from 'vue'

import { UForm, UTreeSelect, type TreeSelectProps } from '../../../index'
import { setOverlayContainer } from '../../_internal/overlay-container'

interface NodeItem {
  value: string | number
  label: string
  locked?: boolean
  children?: NodeItem[]
}

const TREE_DATA: NodeItem[] = [
  {
    value: 'cn',
    label: '中国',
    children: [
      {
        value: 'bj',
        label: '北京',
        children: [
          { value: 'hd', label: '海淀' },
          { value: 'cy', label: '朝阳' }
        ]
      },
      { value: 'sh', label: '上海' }
    ]
  },
  { value: 'jp', label: '日本', children: [{ value: 'tyo', label: '东京' }] }
]

const mounted: { app: App; host: HTMLElement }[] = []

function mountTreeSelect(props: Record<string, unknown> = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  setOverlayContainer(host)

  const model = ref(props.modelValue as string | number | undefined)
  const text = ref(props.text as string | undefined)
  const events: { name: string; payload: unknown }[] = []

  const app = createApp({
    render() {
      return h(UTreeSelect, {
        ...props,
        modelValue: model.value,
        text: text.value,
        'onUpdate:modelValue': (value?: string | number) => {
          events.push({ name: 'update:modelValue', payload: value })
          model.value = value
        },
        'onUpdate:text': (val?: string) => {
          events.push({ name: 'update:text', payload: val })
          text.value = val
        },
        onChange: (node?: Record<string, any>) => {
          events.push({ name: 'change', payload: node })
        },
        onClear: () => {
          events.push({ name: 'clear', payload: undefined })
        }
      })
    }
  })

  app.mount(host)
  mounted.push({ app, host })

  return { host, model, text, events }
}

function triggerEl(host: HTMLElement) {
  return host.querySelector<HTMLElement>('.um-tree-select')!
}

async function openSheet(host: HTMLElement) {
  triggerEl(host).dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await nextTick()
  await nextTick()
}

function queryOptions(host: HTMLElement) {
  return [...host.querySelectorAll<HTMLElement>('.um-tree-select__option')]
}

function queryLabels(host: HTMLElement) {
  return queryOptions(host).map((el) =>
    el.querySelector('.um-tree-select__option-label')?.textContent?.trim()
  )
}

function findOption(host: HTMLElement, label: string) {
  const option = queryOptions(host).find(
    (el) => el.querySelector('.um-tree-select__option-label')?.textContent?.trim() === label
  )
  expect(option, `未找到节点：${label}`).toBeTruthy()
  return option!
}

async function toggleNodeExpand(host: HTMLElement, label: string) {
  const expandBtn = findOption(host, label).querySelector<HTMLButtonElement>(
    '.um-tree-select__expand'
  )
  expect(expandBtn, `节点 ${label} 缺少展开按钮`).toBeTruthy()
  expandBtn!.click()
  await nextTick()
}

async function clickNode(host: HTMLElement, label: string) {
  findOption(host, label).click()
  await nextTick()
}

async function typeSearch(host: HTMLElement, keyword: string) {
  const input = host.querySelector<HTMLInputElement>('.um-tree-select__search-input')!
  input.value = keyword
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  while (mounted.length) {
    const { app, host } = mounted.pop()!
    app.unmount()
    host.remove()
  }
  setOverlayContainer(undefined)
})

describe('Mobile UTreeSelect', () => {
  it('打开 BottomSheet、展开/收起节点、选中节点后回显并触发事件', async () => {
    const { host, model, events } = mountTreeSelect({ data: TREE_DATA })

    expect(triggerEl(host).querySelector('.um-tree-select__value')?.textContent?.trim()).toBe(
      '请选择'
    )

    await openSheet(host)
    // 默认仅展示根节点
    expect(queryLabels(host)).toEqual(['中国', '日本'])

    // 点击展开按钮不触发选中
    await toggleNodeExpand(host, '中国')
    expect(queryLabels(host)).toEqual(['中国', '北京', '上海', '日本'])
    expect(model.value).toBeUndefined()

    // 展开二级节点后再收起一级节点
    await toggleNodeExpand(host, '北京')
    expect(queryLabels(host)).toEqual(['中国', '北京', '海淀', '朝阳', '上海', '日本'])
    await toggleNodeExpand(host, '中国')
    expect(queryLabels(host)).toEqual(['中国', '日本'])

    // 重新展开并选中叶子节点「海淀」
    await toggleNodeExpand(host, '中国')
    await clickNode(host, '海淀')

    expect(model.value).toBe('hd')
    expect(events.map((e) => e.name)).toEqual(['update:modelValue', 'update:text', 'change'])
    expect(events[0]!.payload).toBe('hd')
    expect(events[1]!.payload).toBe('海淀')
    expect(events[2]!.payload).toEqual({ value: 'hd', label: '海淀' })
    expect(triggerEl(host).querySelector('.um-tree-select__value')?.textContent?.trim()).toBe(
      '海淀'
    )
    // 选中后自动关闭面板
    expect(triggerEl(host).getAttribute('aria-expanded')).toBe('false')

    // 重开面板自动展开选中节点的祖先链，并标记选中态
    await openSheet(host)
    expect(queryLabels(host)).toEqual(['中国', '北京', '海淀', '朝阳', '上海', '日本'])
    expect(findOption(host, '海淀').getAttribute('aria-selected')).toBe('true')
  })

  it('expandAll 为 true 时打开面板默认展开全部节点', async () => {
    const { host } = mountTreeSelect({ data: TREE_DATA, expandAll: true })

    await openSheet(host)
    expect(queryLabels(host)).toEqual(['中国', '北京', '海淀', '朝阳', '上海', '日本', '东京'])
  })

  it('清空操作重置 modelValue 与文案并触发 clear，clearable=false 不展示清除按钮', async () => {
    const { host, model, events } = mountTreeSelect({ data: TREE_DATA, modelValue: 'sh' })

    expect(triggerEl(host).querySelector('.um-tree-select__value')?.textContent?.trim()).toBe(
      '上海'
    )
    const clearBtn = triggerEl(host).querySelector<HTMLButtonElement>('.um-tree-select__clear')!
    expect(clearBtn).toBeTruthy()

    events.length = 0
    clearBtn.click()
    await nextTick()

    expect(model.value).toBeUndefined()
    expect(triggerEl(host).getAttribute('aria-expanded')).toBe('false')
    expect(events.map((e) => e.name)).toEqual([
      'update:text',
      'update:modelValue',
      'change',
      'clear'
    ])
    expect(events[0]!.payload).toBeUndefined()
    expect(events[1]!.payload).toBeUndefined()
    expect(events[2]!.payload).toBeUndefined()

    const { host: host2 } = mountTreeSelect({ data: TREE_DATA, modelValue: 'sh', clearable: false })
    expect(triggerEl(host2).querySelector('.um-tree-select__clear')).toBeNull()
  })

  it('disabledNode 支持字段名与函数，禁用节点不可选中但仍可展开选择子级', async () => {
    const lockedTree: NodeItem[] = [
      { value: 'root', label: '总部', locked: true, children: [{ value: 'sub', label: '分部' }] }
    ]

    const { host, model, events } = mountTreeSelect({ data: lockedTree, disabledNode: 'locked' })

    await openSheet(host)
    const rootOpt = findOption(host, '总部')
    expect(rootOpt.classList.contains('is-disabled')).toBe(true)
    expect(rootOpt.getAttribute('aria-disabled')).toBe('true')

    // 点击禁用节点不选中且面板保持打开
    await clickNode(host, '总部')
    expect(model.value).toBeUndefined()
    expect(events).toEqual([])
    expect(triggerEl(host).getAttribute('aria-expanded')).toBe('true')

    // 仍可展开禁用父节点并选择子节点
    await toggleNodeExpand(host, '总部')
    await clickNode(host, '分部')
    expect(model.value).toBe('sub')

    // 函数形式禁用指定节点
    const { host: hostFn, model: modelFn } = mountTreeSelect({
      data: TREE_DATA,
      expandAll: true,
      disabledNode: (node: Record<string, any>) => node.value === 'bj'
    })
    await openSheet(hostFn)
    expect(findOption(hostFn, '北京').classList.contains('is-disabled')).toBe(true)
    await clickNode(hostFn, '北京')
    expect(modelFn.value).toBeUndefined()
    await clickNode(hostFn, '海淀')
    expect(modelFn.value).toBe('hd')
  })

  it('filterable 本地搜索平铺命中项、展示祖先路径，无结果展示空态', async () => {
    const { host, model } = mountTreeSelect({ data: TREE_DATA, filterable: true })

    await openSheet(host)
    await typeSearch(host, '海')

    expect(queryLabels(host)).toEqual(['海淀', '上海'])
    expect(
      findOption(host, '海淀').querySelector('.um-tree-select__option-path')?.textContent?.trim()
    ).toBe('中国/北京')
    expect(
      findOption(host, '上海').querySelector('.um-tree-select__option-path')?.textContent?.trim()
    ).toBe('中国')

    // 无命中展示空状态
    await typeSearch(host, '不存在的城市')
    expect(queryOptions(host)).toHaveLength(0)
    expect(host.querySelector('.um-tree-select__empty')?.textContent?.trim()).toBe('暂无数据')

    // 恢复关键词并选中
    await typeSearch(host, '东京')
    await clickNode(host, '东京')
    expect(model.value).toBe('tyo')
    expect(triggerEl(host).querySelector('.um-tree-select__value')?.textContent?.trim()).toBe(
      '东京'
    )
  })

  it('远程 data 函数强制启用搜索，防抖 200ms 并丢弃过期乱序响应', async () => {
    const calls: string[] = []
    const pending: ((nodes: NodeItem[]) => void)[] = []

    const dataFn: TreeSelectProps['data'] = (qs) => {
      calls.push(qs)
      return new Promise((resolve) => {
        pending.push(resolve)
      })
    }

    const { host } = mountTreeSelect({ data: dataFn })

    await vi.advanceTimersByTimeAsync(200)
    await nextTick()
    expect(calls).toEqual([''])

    await openSheet(host)
    expect(host.querySelector('.um-tree-select__search-input')).toBeTruthy()
    expect(host.querySelector('.um-tree-select__loading')?.textContent?.trim()).toBe('加载中...')

    await typeSearch(host, '北')
    await vi.advanceTimersByTimeAsync(200)
    await nextTick()
    expect(calls).toEqual(['', '北'])

    // 后发起的请求先返回
    pending[1]!([{ value: 'bj', label: '北京' }])
    await vi.advanceTimersByTimeAsync(0)
    await nextTick()
    expect(host.querySelector('.um-tree-select__loading')).toBeNull()
    expect(queryLabels(host)).toEqual(['北京'])

    // 先发起的旧请求后返回，被序号守卫丢弃
    pending[0]!([{ value: 'old', label: '旧节点' }])
    await vi.advanceTimersByTimeAsync(0)
    await nextTick()
    expect(queryLabels(host)).toEqual(['北京'])
  })

  it('支持自定义 valueKey / labelKey / childrenKey 与数字 id 匹配', async () => {
    const customTree = [{ id: 1, name: '技术部', sub: [{ id: 101, name: '前端组' }] }]
    const { host, model } = mountTreeSelect({
      data: customTree,
      valueKey: 'id',
      labelKey: 'name',
      childrenKey: 'sub',
      modelValue: '101'
    })

    // 字符串 '101' 兼容命中数字 id 101
    expect(triggerEl(host).querySelector('.um-tree-select__value')?.textContent?.trim()).toBe(
      '前端组'
    )

    await openSheet(host)
    expect(findOption(host, '前端组').getAttribute('aria-selected')).toBe('true')
    await clickNode(host, '技术部')
    expect(model.value).toBe(1)
  })

  it('disabled 阻止打开面板与清除，readonly 仅渲染文本与 text 兜底且不触发 update:text', async () => {
    const { host: disabledHost } = mountTreeSelect({
      data: TREE_DATA,
      modelValue: 'sh',
      disabled: true
    })

    expect(triggerEl(disabledHost).classList.contains('is-disabled')).toBe(true)
    expect(triggerEl(disabledHost).querySelector('.um-tree-select__clear')).toBeNull()
    await openSheet(disabledHost)
    expect(triggerEl(disabledHost).getAttribute('aria-expanded')).toBe('false')

    // 未命中节点 + text 兜底：展示兜底文案且不回发 update:text
    const { host: fallbackHost, events: fallbackEvents } = mountTreeSelect({
      data: TREE_DATA,
      modelValue: 'deleted_id',
      text: '已归档节点'
    })
    expect(
      triggerEl(fallbackHost).querySelector('.um-tree-select__value')?.textContent?.trim()
    ).toBe('已归档节点')
    expect(fallbackEvents.filter((e) => e.name === 'update:text')).toHaveLength(0)

    // readonly 模式：命中节点展示 label，无值展示 FORM_EMPTY_CONTENT，均不发 update:text
    const { host: readonlyHit, events: readonlyHitEvents } = mountTreeSelect({
      data: TREE_DATA,
      modelValue: 'hd',
      readonly: true
    })
    expect(readonlyHit.querySelector('.um-tree-select')).toBeNull()
    expect(readonlyHit.textContent?.trim()).toBe('海淀')
    expect(readonlyHitEvents).toEqual([])

    const { host: readonlyEmpty } = mountTreeSelect({ data: TREE_DATA, readonly: true })
    expect(readonlyEmpty.textContent?.trim()).toBe(FORM_EMPTY_CONTENT)
  })

  it('与 UForm 集成：同步字段值、继承 size/disabled/readonly 并支持 showModified 预览', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    setOverlayContainer(host)

    const model = reactive({ region: 'hd' as string | undefined, archived: 'gone' })
    const formDisabled = ref(false)
    const formReadonly = ref(false)

    const app = createApp({
      render() {
        return h(
          UForm,
          {
            model,
            size: 'small',
            disabled: formDisabled.value,
            readonly: formReadonly.value,
            showModified: true
          },
          () => [
            h(UTreeSelect, { field: 'region', label: '区域', data: TREE_DATA }),
            h(UTreeSelect, { field: 'archived', label: '归档', data: TREE_DATA, text: '历史区域' })
          ]
        )
      }
    })
    app.mount(host)
    mounted.push({ app, host })

    const triggers = [...host.querySelectorAll<HTMLElement>('.um-tree-select')]
    expect(triggers[0]!.classList.contains('um-tree-select--small')).toBe(true)
    expect(triggers[0]!.querySelector('.um-tree-select__value')?.textContent?.trim()).toBe('海淀')
    expect(triggers[1]!.querySelector('.um-tree-select__value')?.textContent?.trim()).toBe(
      '历史区域'
    )

    // 通过弹层修改表单字段，验证 model 更新与变更前预览
    triggers[0]!.click()
    await nextTick()
    await nextTick()
    await clickNode(host, '上海')

    expect(model.region).toBe('sh')
    expect(host.querySelector('.um-form__data-before')?.textContent).toBe('变更前：海淀')

    // 继承表单 disabled
    formDisabled.value = true
    await nextTick()
    expect(triggers[0]!.classList.contains('is-disabled')).toBe(true)

    // 继承表单 readonly（含 text 兜底展示）
    formDisabled.value = false
    formReadonly.value = true
    await nextTick()
    expect(host.querySelector('.um-tree-select')).toBeNull()
    expect(host.textContent).toContain('上海')
    expect(host.textContent).toContain('历史区域')
  })
})
