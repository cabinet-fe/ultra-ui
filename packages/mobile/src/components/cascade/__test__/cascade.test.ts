// @vitest-environment happy-dom

import { FORM_EMPTY_CONTENT } from '@veltra/utils'
import { afterEach, describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick, reactive, ref } from 'vue'

import { UForm, type FormExposed } from '../../../index'
import { setOverlayContainer } from '../../_internal/overlay-container'
import UCascade from '../cascade.vue'

const regionData = [
  {
    value: 'zj',
    label: '浙江',
    children: [
      {
        value: 'hz',
        label: '杭州',
        children: [
          { value: 'xh', label: '西湖' },
          { value: 'bj', label: '滨江' }
        ]
      },
      { value: 'nb', label: '宁波', children: [{ value: 'yz', label: '鄞州' }] }
    ]
  },
  { value: 'js', label: '江苏', children: [{ value: 'nj', label: '南京' }] }
]

const customChildrenData = [
  {
    code: 'east',
    name: '华东',
    items: [
      { code: 'sh', name: '上海', items: [{ code: 'pd', name: '浦东' }] },
      { code: 'sz', name: '苏州' }
    ]
  }
]

function mountCascade(props: Record<string, unknown> = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  setOverlayContainer(host)

  const model = ref(props.modelValue)
  const events: { name: string; args: unknown[] }[] = []

  const app = createApp({
    render() {
      return h(UCascade, {
        ...props,
        modelValue: model.value,
        'onUpdate:modelValue': (value: unknown) => {
          events.push({ name: 'update:modelValue', args: [value] })
          model.value = value
        },
        'onUpdate:label': (label?: string | string[]) => {
          events.push({ name: 'update:label', args: [label] })
        },
        onChange: (...args: unknown[]) => {
          events.push({ name: 'change', args })
        },
        onClear: () => {
          events.push({ name: 'clear', args: [] })
        }
      })
    }
  })

  app.mount(host)

  return {
    host,
    model,
    events,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

function triggerEl(host: HTMLElement) {
  return host.querySelector<HTMLElement>('.um-cascade')!
}

async function openSheet(host: HTMLElement) {
  triggerEl(host).dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await nextTick()
  await nextTick()
}

function queryOptions(host: HTMLElement) {
  return [...host.querySelectorAll<HTMLElement>('.um-cascade__option')]
}

function queryTabs(host: HTMLElement) {
  return [...host.querySelectorAll<HTMLButtonElement>('.um-cascade__tab')]
}

async function clickOption(host: HTMLElement, label: string) {
  const option = queryOptions(host).find(
    (el) => el.querySelector('.um-cascade__option-label')?.textContent?.trim() === label
  )
  expect(option, `未找到选项：${label}`).toBeTruthy()
  option!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await nextTick()
}

function resetBodyStyle() {
  document.body.style.position = ''
  document.body.style.top = ''
  document.body.style.left = ''
  document.body.style.width = ''
  document.body.style.overflow = ''
}

afterEach(() => {
  setOverlayContainer(undefined)
  resetBodyStyle()
  document.body.innerHTML = ''
})

describe('Mobile UCascade', () => {
  it('单选模式：下钻、面包屑回跳、提交完整路径与重开自动定位', async () => {
    const { host, model, events, unmount } = mountCascade({
      data: regionData,
      placeholder: '选择地区'
    })

    try {
      await openSheet(host)
      expect(queryTabs(host).map((el) => el.textContent?.trim())).toEqual(['选择地区'])
      expect(
        queryOptions(host).map((el) => el.querySelector('.um-cascade__option-label')?.textContent)
      ).toEqual(['浙江', '江苏'])

      // 下钻到杭州
      await clickOption(host, '浙江')
      await clickOption(host, '杭州')
      expect(queryTabs(host).map((el) => el.textContent?.trim())).toEqual([
        '选择地区',
        '浙江',
        '杭州'
      ])

      // 点击面包屑回跳至「浙江」层级再选「宁波」
      queryTabs(host)[1]!.click()
      await nextTick()
      expect(queryTabs(host).map((el) => el.textContent?.trim())).toEqual(['选择地区', '浙江'])

      await clickOption(host, '宁波')
      await clickOption(host, '鄞州')

      expect(model.value).toBe('zj/nb/yz')
      expect(triggerEl(host).querySelector('.um-cascade__value')?.textContent?.trim()).toBe(
        '浙江/宁波/鄞州'
      )

      const lastLabel = [...events].reverse().find((e) => e.name === 'update:label')
      const lastChange = [...events].reverse().find((e) => e.name === 'change')
      expect(lastLabel?.args).toEqual(['浙江/宁波/鄞州'])
      expect(lastChange?.args).toEqual([
        { value: 'yz', label: '鄞州', fullLabel: '浙江/宁波/鄞州' },
        '浙江/宁波/鄞州'
      ])

      // 重开自动定位到已选路径并高亮叶子节点
      await openSheet(host)
      expect(queryTabs(host).map((el) => el.textContent?.trim())).toEqual([
        '选择地区',
        '浙江',
        '宁波'
      ])
      const active = queryOptions(host).find((el) => el.classList.contains('is-active'))
      expect(active?.querySelector('.um-cascade__option-label')?.textContent?.trim()).toBe('鄞州')
    } finally {
      unmount()
    }
  })

  it('strict 控制非叶子提交行为，showFullPath: false 仅提交叶子值', async () => {
    const strictCtx = mountCascade({ data: regionData, strict: true })
    try {
      await openSheet(strictCtx.host)
      await clickOption(strictCtx.host, '浙江')
      // strict: true 非叶子仅展开不提交
      expect(strictCtx.model.value).toBeUndefined()

      await clickOption(strictCtx.host, '杭州')
      expect(strictCtx.model.value).toBeUndefined()

      await clickOption(strictCtx.host, '西湖')
      expect(strictCtx.model.value).toBe('zj/hz/xh')
    } finally {
      strictCtx.unmount()
    }

    const leafOnlyCtx = mountCascade({ data: regionData, strict: false, showFullPath: false })
    try {
      await openSheet(leafOnlyCtx.host)
      await clickOption(leafOnlyCtx.host, '浙江')
      // strict: false 非叶子也会提交，showFullPath: false 只落节点自身值
      expect(leafOnlyCtx.model.value).toBe('zj')

      await clickOption(leafOnlyCtx.host, '杭州')
      await clickOption(leafOnlyCtx.host, '滨江')
      expect(leafOnlyCtx.model.value).toBe('bj')
      expect(
        triggerEl(leafOnlyCtx.host).querySelector('.um-cascade__value')?.textContent?.trim()
      ).toBe('滨江')
    } finally {
      leafOnlyCtx.unmount()
    }
  })

  it('多选模式：自定义 childrenKey 子树级联、暂存取消/确定落盘及关闭标签移除', async () => {
    const { host, model, events, unmount } = mountCascade({
      data: customChildrenData,
      multiple: true,
      labelKey: 'name',
      valueKey: 'code',
      childrenKey: 'items'
    })

    try {
      await openSheet(host)

      // 点击父节点复选框，验证自定义 childrenKey 下子树全部级联勾选
      const rootCheckbox =
        queryOptions(host)[0]!.querySelector<HTMLElement>('.um-cascade__checkbox')!
      rootCheckbox.click()
      await nextTick()

      // 点击取消：丢弃暂存，不修改 modelValue
      host.querySelector<HTMLButtonElement>('.um-cascade__cancel')!.click()
      await nextTick()
      expect(model.value).toBeUndefined()

      // 再次打开勾选父节点并点确定落盘
      await openSheet(host)
      queryOptions(host)[0]!.querySelector<HTMLElement>('.um-cascade__checkbox')!.click()
      await nextTick()
      host.querySelector<HTMLButtonElement>('.um-cascade__confirm')!.click()
      await nextTick()

      expect(model.value).toEqual(['east', 'sh', 'pd', 'sz'])
      const tagLabels = [...host.querySelectorAll('.um-cascade__tag-label')].map((el) =>
        el.textContent?.trim()
      )
      expect(tagLabels).toEqual(['华东', '上海', '浦东'])
      expect(host.querySelector('.um-cascade__tag.is-rest')?.textContent?.trim()).toBe('1+')

      // 关闭第一个标签，触发对应移除与同步事件
      host.querySelector<HTMLButtonElement>('.um-cascade__tag-close')!.click()
      await nextTick()
      expect(model.value).toEqual(['sh', 'pd', 'sz'])
      const lastLabel = [...events].reverse().find((e) => e.name === 'update:label')
      expect(lastLabel?.args).toEqual([['上海', '浦东', '苏州']])

      // 重新打开后再次点击根节点勾选 -> 先全选再取消，验证子树全部取消勾选
      await openSheet(host)
      const rootCb = queryOptions(host)[0]!.querySelector<HTMLElement>('.um-cascade__checkbox')!
      rootCb.click()
      await nextTick()
      rootCb.click()
      await nextTick()
      host.querySelector<HTMLButtonElement>('.um-cascade__confirm')!.click()
      await nextTick()
      expect(model.value).toEqual([])
    } finally {
      unmount()
    }
  })

  it('搜索过滤：匹配展示祖先副标题、搜索选中叶子及空态', async () => {
    const { host, model, unmount } = mountCascade({ data: regionData, filterable: true })

    try {
      await openSheet(host)
      const input = host.querySelector<HTMLInputElement>('.um-cascade__search-input')!

      input.value = '西湖'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()

      const results = queryOptions(host)
      expect(results).toHaveLength(1)
      expect(results[0]!.querySelector('.um-cascade__option-label')?.textContent?.trim()).toBe(
        '西湖'
      )
      expect(results[0]!.querySelector('.um-cascade__option-path')?.textContent?.trim()).toBe(
        '浙江/杭州'
      )

      // 搜索命中无数据时展示空态
      input.value = '不存在的城市'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
      expect(host.querySelector('.um-cascade__empty')?.textContent?.trim()).toBe('暂无数据')

      // 重新搜索并选中叶子节点
      input.value = '南京'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
      await clickOption(host, '南京')
      expect(model.value).toBe('js/nj')
      expect(triggerEl(host).querySelector('.um-cascade__value')?.textContent?.trim()).toBe(
        '江苏/南京'
      )
    } finally {
      unmount()
    }
  })

  it('清空、disabled / readonly 与 text 兜底文案', async () => {
    // text 兜底与清空
    const clearCtx = mountCascade({
      data: regionData,
      modelValue: 'unknown/path',
      text: '已下线地区'
    })
    try {
      expect(
        triggerEl(clearCtx.host).querySelector('.um-cascade__value')?.textContent?.trim()
      ).toBe('已下线地区')

      clearCtx.host.querySelector<HTMLButtonElement>('.um-cascade__clear')!.click()
      await nextTick()
      expect(clearCtx.model.value).toBeUndefined()
      expect(clearCtx.events.some((e) => e.name === 'clear')).toBe(true)
    } finally {
      clearCtx.unmount()
    }

    // disabled 阻止打开且隐藏清除按钮
    const disabledCtx = mountCascade({ data: regionData, modelValue: 'zj/hz/xh', disabled: true })
    try {
      expect(disabledCtx.host.querySelector('.um-cascade__clear')).toBeNull()
      await openSheet(disabledCtx.host)
      expect(disabledCtx.host.querySelector('.um-sheet')).toBeNull()
    } finally {
      disabledCtx.unmount()
    }

    // readonly 单选空值与多选标签
    const readonlyEmpty = mountCascade({ data: regionData, readonly: true })
    try {
      expect(readonlyEmpty.host.textContent?.trim()).toBe(FORM_EMPTY_CONTENT)
    } finally {
      readonlyEmpty.unmount()
    }

    const readonlyMulti = mountCascade({
      data: regionData,
      multiple: true,
      readonly: true,
      modelValue: ['xh', 'nj']
    })
    try {
      const tags = [...readonlyMulti.host.querySelectorAll('.um-cascade__tag')].map((el) =>
        el.textContent?.trim()
      )
      expect(tags).toEqual(['西湖', '南京'])
    } finally {
      readonlyMulti.unmount()
    }
  })

  it('与 UForm 集成：选择回写表单模型、展示变更前预览与 reset 还原', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    setOverlayContainer(host)

    const model = reactive({ region: 'zj/hz/xh' })
    const formRef = ref<FormExposed>()
    const app = createApp(() =>
      h(UForm, { ref: formRef, model, showModified: true }, () =>
        h(UCascade, { field: 'region', label: '所在地区', data: regionData })
      )
    )
    app.mount(host)

    try {
      await openSheet(host)
      queryTabs(host)[0]!.click()
      await nextTick()
      await clickOption(host, '江苏')
      await clickOption(host, '南京')

      expect(model.region).toBe('js/nj')
      expect(host.querySelector('.um-form__data-before')?.textContent).toBe(
        '变更前：浙江/杭州/西湖'
      )

      formRef.value!.reset()
      await nextTick()
      expect(model.region).toBe('zj/hz/xh')
      expect(host.querySelector('.um-form__data-before')).toBeNull()
    } finally {
      app.unmount()
      host.remove()
    }
  })
})
