// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, defineComponent, h, type VNode } from 'vue'

import {
  useNodeInterceptor,
  type NodeInterceptorOptions,
  type SlotRenderItem
} from './use-node-interceptor'

const Probe = defineComponent({
  name: 'Probe',
  props: { field: String, label: String, labelPosition: String, modelValue: String },
  setup() {
    return () => h('span')
  }
})

const FormItem = defineComponent({
  name: 'UFormItem',
  props: { field: String },
  setup() {
    return () => h('div')
  }
})

const desktopKeys = ['label', 'rules', 'span', 'tips', 'readonly', 'field']
const mobileKeys = [
  'label',
  'labelPosition',
  'labelWidth',
  'rules',
  'span',
  'tips',
  'readonly',
  'field'
]

function renderItems(
  options: NodeInterceptorOptions,
  slot?: () => VNode[]
): SlotRenderItem[] | null {
  const host = document.createElement('div')
  document.body.appendChild(host)
  let items: SlotRenderItem[] | null = null

  const Host = defineComponent({
    name: 'Host',
    setup() {
      const { getSlotsNodes } = useNodeInterceptor(options)
      return () => {
        items = getSlotsNodes()
        return h('div')
      }
    }
  })

  const app = createApp({
    render() {
      return slot ? h(Host, null, { default: slot }) : h(Host)
    }
  })
  app.mount(host)
  app.unmount()
  host.remove()
  return items
}

describe('useNodeInterceptor', () => {
  it('没有默认插槽时返回 null', () => {
    expect(renderItems({ formItemKeys: desktopKeys })).toBeNull()
  })

  it('desktop 只透传原键，缺省键保留 undefined，并忽略 kebab', () => {
    const items = renderItems({ formItemKeys: desktopKeys }, () => [
      h(Probe, { field: 'name', label: '姓名', labelPosition: 'top', 'label-width': 80 })
    ])

    expect(items).toHaveLength(1)
    expect(items![0]).toMatchObject({
      isFormItem: false,
      field: 'name',
      formItemProps: {
        label: '姓名',
        rules: undefined,
        span: undefined,
        tips: undefined,
        readonly: undefined,
        field: 'name'
      },
      renderKey: 'uform:Probe:name'
    })
    expect(items![0]!.formItemProps).not.toHaveProperty('labelPosition')
    expect(items![0]!.formItemProps).not.toHaveProperty('labelWidth')
  })

  it('mobile 读取 kebab，并省略缺省键', () => {
    const items = renderItems({ formItemKeys: mobileKeys, resolveKebab: true }, () => [
      h(Probe, { field: 'name', label: '姓名', 'label-position': 'top' } as Record<string, unknown>)
    ])

    expect(items![0]!.formItemProps).toEqual({ label: '姓名', labelPosition: 'top', field: 'name' })
  })

  it('识别 UFormItem，优先使用调用方 key，重复节点追加序号', () => {
    const items = renderItems({ formItemKeys: desktopKeys }, () => [
      h(FormItem, { key: 'own', field: 'a' }),
      h(Probe, { field: 'name', modelValue: 'camel', 'model-value': 'kebab' }),
      h(Probe, { field: 'name' })
    ])

    expect(items!.map((item) => item.isFormItem)).toEqual([true, false, false])
    expect(items![0]!.renderKey).toBe('own')
    expect(items![1]!.modelValue).toBe('kebab')
    expect(items![1]!.renderKey).toBe('uform:Probe:name')
    expect(items![2]!.renderKey).toBe('uform:Probe:name#1')
  })
})
