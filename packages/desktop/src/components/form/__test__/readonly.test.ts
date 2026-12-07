// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick, reactive, type Component } from 'vue'

import type { ConditionExpression, ConditionField } from '../../../types'
import { UAutoComplete } from '../../auto-complete'
import { UCascade } from '../../cascade'
import { UCheckboxGroup } from '../../checkbox-group'
import { UConditionEditor } from '../../condition-editor'
import { UDatePicker } from '../../date-picker'
import { UMultiSelect } from '../../multi-select'
import { UMultiTreeSelect } from '../../multi-tree-select'
import { UPalette } from '../../palette'
import { USelect } from '../../select'
import { UTimePicker } from '../../time-picker'
import { UTreeSelect } from '../../tree-select'
import { UForm } from '../index'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const behaviorOptions = [
  { label: '事件', value: 'event' },
  { label: '接口', value: 'api' }
]

const treeData = [
  { label: '中国', value: 'cn' },
  { label: '日本', value: 'jp' }
]

const cascadeData = [
  {
    label: '浙江省',
    value: 'zhejiang',
    children: [
      {
        label: '杭州市',
        value: 'hangzhou',
        children: [
          { label: '西湖区', value: 'xihu' },
          { label: '余杭区', value: 'yuhang' }
        ]
      }
    ]
  },
  { label: '江苏省', value: 'jiangsu' }
]

const conditionFields: ConditionField[] = [{ label: '年龄', value: 'age', type: 'number' }]

/**
 * 只读表单内放一个显式 readonly=false 的控件。
 * 控件是裸 field，由 UForm 自动包表单项并按 field 读写 model。
 */
function mountUnlocked(component: Component, props: Record<string, unknown> = {}, value?: unknown) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const model = reactive<Record<string, any>>({ value })

  const app = createApp({
    render() {
      return h(
        UForm,
        { model, readonly: true },
        { default: () => h(component, { field: 'value', readonly: false, ...props }) }
      )
    }
  })

  app.mount(host)

  return {
    host,
    model,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

function click(el: Element) {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
}

/** 等下拉面板（已 teleport 到 body）渲染出 selector 命中的元素 */
async function waitForPanel<T extends Element>(selector: string): Promise<T[]> {
  for (let attempt = 0; attempt < 20; attempt++) {
    await nextTick()
    await sleep(25)
    const els = document.body.querySelectorAll<T>(selector)
    if (els.length) return [...els]
  }

  return [...document.body.querySelectorAll<T>(selector)]
}

const triggerControls: [string, Component][] = [
  ['USelect', USelect],
  ['UTreeSelect', UTreeSelect],
  ['UDatePicker', UDatePicker],
  ['UTimePicker', UTimePicker],
  ['UCascade', UCascade],
  ['UAutoComplete', UAutoComplete]
]

describe('UForm 只读态下组合控件显式 readonly=false', () => {
  it.each(triggerControls)('%s 内部输入框不被表单只读接管', (_, component) => {
    const { host, unmount } = mountUnlocked(component)

    expect(host.querySelector('input')).not.toBeNull()
    unmount()
  })

  it('USelect 可展开并选中', async () => {
    const { host, model, unmount } = mountUnlocked(USelect, { options: behaviorOptions })

    click(host.querySelector('input')!)
    const options = await waitForPanel<HTMLElement>('.u-select__option')
    expect(options).toHaveLength(2)

    click(options[1]!)
    await nextTick()
    await sleep(50)
    expect(model.value).toBe('api')

    unmount()
  })

  it('UCheckboxGroup 可勾选', async () => {
    const { host, model, unmount } = mountUnlocked(UCheckboxGroup, { items: behaviorOptions }, [])

    host.querySelector<HTMLInputElement>('.u-checkbox__native')!.click()
    await nextTick()

    expect(model.value).toEqual(['event'])
    unmount()
  })

  it('UMultiSelect 面板内的选项与全选可勾选', async () => {
    const { host, model, unmount } = mountUnlocked(UMultiSelect, { options: behaviorOptions }, [])

    click(host.querySelector('.u-multi-select')!)
    const options = await waitForPanel<HTMLElement>('.u-multi-select__option')
    expect(options).toHaveLength(2)

    options[0]!.querySelector<HTMLInputElement>('.u-checkbox__native')!.click()
    await nextTick()
    expect(model.value).toEqual(['event'])

    document.body
      .querySelector<HTMLInputElement>('.u-multi-select__content-header .u-checkbox__native')!
      .click()
    await nextTick()
    expect(model.value).toEqual(['event', 'api'])

    unmount()
  })

  it('UMultiTreeSelect 面板内的节点复选框可勾选', async () => {
    const { host, model, unmount } = mountUnlocked(
      UMultiTreeSelect,
      { data: treeData, expandAll: true },
      []
    )

    click(host.querySelector('.u-multi-tree-select')!)
    await waitForPanel('.u-tree__node-content')
    const node = [...document.body.querySelectorAll<HTMLElement>('.u-tree__node-content')].find(
      (el) => el.textContent?.includes('中国')
    )!
    node.querySelector<HTMLInputElement>('.u-checkbox__native')!.click()
    await nextTick()
    await sleep(50)

    expect(model.value).toEqual(['cn'])
    unmount()
  })

  it('UCascade 多选面板可过滤并勾选', async () => {
    const { host, model, unmount } = mountUnlocked(
      UCascade,
      { data: cascadeData, multiple: true, filterable: true },
      []
    )

    click(host.querySelector('.u-cascade')!)
    const filter = (await waitForPanel<HTMLInputElement>('.u-cascade__panel-filter input'))[0]!
    filter.value = '浙江'
    filter.dispatchEvent(new Event('input', { bubbles: true }))
    const checkboxes = await waitForPanel<HTMLInputElement>(
      '.u-cascade-panel-item__option .u-checkbox__native'
    )
    expect(checkboxes).toHaveLength(1)

    checkboxes[0]!.click()
    await nextTick()
    await sleep(50)
    expect(model.value).toEqual(['zhejiang', 'hangzhou', 'xihu', 'yuhang'])
    unmount()
  })

  it('UConditionEditor 内部下拉保持可操作', () => {
    const expression: ConditionExpression = {
      type: 'group',
      connectors: [],
      children: [
        {
          type: 'condition',
          field: 'age',
          operator: 'gt',
          value: { kind: 'constant', value: '18' }
        }
      ]
    }
    const { host, unmount } = mountUnlocked(
      UConditionEditor,
      { fields: conditionFields },
      expression
    )

    expect(host.querySelector('.u-condition-editor__field input')).not.toBeNull()
    unmount()
  })

  it('UPalette 面板内的 HEX 输入框保持可输入', async () => {
    const { host, unmount } = mountUnlocked(UPalette, {}, '#1890FF')

    click(host.querySelector('.u-palette')!)
    const inputs = await waitForPanel<HTMLInputElement>('.u-palette__color-hexa input')

    expect(inputs).toHaveLength(1)
    // 等 usePop 的异步定位回调跑完再卸载，避免回调访问已销毁元素
    await sleep(0)
    unmount()
  })
})
