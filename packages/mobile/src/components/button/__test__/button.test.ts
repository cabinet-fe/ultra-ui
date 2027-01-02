// @vitest-environment happy-dom

import { useConfig } from '@veltra/compositions'
import type { ComponentSize } from '@veltra/utils'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, ref, type App, type VNode } from 'vue'

import {
  UAvatar,
  UBadge,
  UButton,
  UCard,
  UCollapse,
  UCollapseItem,
  UDescriptions,
  UDescriptionsItem,
  UForm,
  UMessageConfirm,
  USpace,
  USteps,
  UTabs,
  UTag
} from '../../../index'

const { setConfig } = useConfig()

const mounted: { app: App; host: HTMLElement }[] = []

function mount(render: () => VNode) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render })
  app.mount(host)
  mounted.push({ app, host })
  return host
}

afterEach(() => {
  setConfig({ size: 'default' })
  while (mounted.length) {
    const { app, host } = mounted.pop()!
    app.unmount()
    host.remove()
  }
})

describe('Mobile UButton 基础行为', () => {
  it('正常点击触发 click 事件，并支持 type 与 propagate 控制冒泡', async () => {
    const onBtnClick = vi.fn()
    const onParentClick = vi.fn()
    const propagate = ref(true)

    const host = mount(() =>
      h('div', { onClick: onParentClick }, [
        h(
          UButton,
          { type: 'primary', propagate: propagate.value, onClick: onBtnClick },
          () => '提交'
        )
      ])
    )

    const btn = host.querySelector<HTMLButtonElement>('button.um-button')!
    expect(btn.textContent?.trim()).toBe('提交')
    expect(btn.classList.contains('um-button--default')).toBe(true)
    expect(btn.classList.contains('um-button--color-primary')).toBe(true)

    btn.click()
    expect(onBtnClick).toHaveBeenCalledTimes(1)
    expect(onParentClick).toHaveBeenCalledTimes(1)

    propagate.value = false
    await nextTick()
    btn.click()
    expect(onBtnClick).toHaveBeenCalledTimes(2)
    expect(onParentClick).toHaveBeenCalledTimes(1)
  })

  it('disabled 或 loading 时阻止点击与冒泡，loading 渲染加载图标', () => {
    const onDisabledClick = vi.fn()
    const onLoadingClick = vi.fn()
    const onParentClick = vi.fn()

    const host = mount(() =>
      h('div', { onClick: onParentClick }, [
        h(UButton, { disabled: true, onClick: onDisabledClick }, () => '禁用'),
        h(UButton, { loading: true, onClick: onLoadingClick }, () => '加载中')
      ])
    )

    const [disabledBtn, loadingBtn] = [...host.querySelectorAll<HTMLButtonElement>('button')]
    expect(disabledBtn!.classList.contains('is-disabled')).toBe(true)
    expect(loadingBtn!.classList.contains('is-loading')).toBe(true)
    expect(loadingBtn!.querySelector('.um-button__icon.is-loading')).toBeTruthy()

    disabledBtn!.click()
    loadingBtn!.click()
    expect(onDisabledClick).not.toHaveBeenCalled()
    expect(onLoadingClick).not.toHaveBeenCalled()
    expect(onParentClick).not.toHaveBeenCalled()
  })
})

describe('Mobile 非表单组件全局 size 配置联动', () => {
  it('未传 size 时全部非表单组件响应 setConfig({ size }) 动态切换', async () => {
    const host = mount(() =>
      h('div', [
        h(UButton, () => '按钮'),
        h(UTag, () => '标签'),
        h(UAvatar, () => '头'),
        h(UCard, () => '卡片'),
        h(UDescriptions, () => [h(UDescriptionsItem, { label: '名称' }, () => '内容')]),
        h(USteps, { items: [{ label: '一' }, { label: '二' }], current: 0 }),
        h(UTabs, {
          modelValue: 'a',
          items: [
            { key: 'a', name: 'Tab A' },
            { key: 'b', name: 'Tab B' }
          ]
        }),
        h(UCollapse, { defaultCollapseAll: true }, () => [
          h(UCollapseItem, { value: 'a', title: '面板' }, () => '内容')
        ]),
        h(UBadge, { value: 5 }),
        h(UMessageConfirm, { message: '确认操作' }),
        h(USpace, () => [h('span', 'A'), h('span', 'B')])
      ])
    )

    const expectAllSize = (size: ComponentSize) => {
      expect(host.querySelector(`.um-button--${size}`)).toBeTruthy()
      expect(host.querySelector(`.um-tag--${size}`)).toBeTruthy()
      expect(host.querySelector(`.um-avatar--${size}`)).toBeTruthy()
      expect(host.querySelector(`.um-card--${size}`)).toBeTruthy()
      expect(host.querySelector(`.um-descriptions--${size}`)).toBeTruthy()
      expect(host.querySelector(`.um-steps--${size}`)).toBeTruthy()
      expect(host.querySelector(`.um-tabs-bar--${size}`)).toBeTruthy()
      expect(host.querySelector(`.um-collapse--${size}`)).toBeTruthy()
      expect(host.querySelector(`.um-badge__sup.um-badge--${size}`)).toBeTruthy()
      expect(host.querySelector(`.um-message-confirm--${size}`)).toBeTruthy()
      expect(host.querySelector(`.um-space--${size}`)).toBeTruthy()
    }

    expectAllSize('default')

    setConfig({ size: 'small' })
    await nextTick()
    expectAllSize('small')

    setConfig({ size: 'large' })
    await nextTick()
    expectAllSize('large')
  })

  it('显式传 size prop 优先级高于全局配置，USpace 数字与元组不受全局覆盖', async () => {
    setConfig({ size: 'small' })

    const host = mount(() =>
      h('div', [
        h(UButton, { size: 'large' }, () => '大按钮'),
        h(UTag, { size: 'large' }, () => '大标签'),
        h(UAvatar, { size: 'large' }, () => '大'),
        h(UCard, { size: 'large' }, () => '大卡片'),
        h(UDescriptions, { size: 'large' }),
        h(USteps, { size: 'large', items: [{ label: '一' }] }),
        h(UTabs, { size: 'large', modelValue: 'a', items: [{ key: 'a', name: 'A' }] }),
        h(UCollapse, { size: 'large', defaultCollapseAll: true }),
        h(UBadge, { size: 'large', value: 3 }),
        h(UMessageConfirm, { size: 'large', message: '提示' }),
        h(USpace, { size: 12 }),
        h(USpace, { size: [8, 16] })
      ])
    )

    expect(host.querySelector('.um-button--large')).toBeTruthy()
    expect(host.querySelector('.um-tag--large')).toBeTruthy()
    expect(host.querySelector('.um-avatar--large')).toBeTruthy()
    expect(host.querySelector('.um-card--large')).toBeTruthy()
    expect(host.querySelector('.um-descriptions--large')).toBeTruthy()
    expect(host.querySelector('.um-steps--large')).toBeTruthy()
    expect(host.querySelector('.um-tabs-bar--large')).toBeTruthy()
    expect(host.querySelector('.um-collapse--large')).toBeTruthy()
    expect(host.querySelector('.um-badge__sup.um-badge--large')).toBeTruthy()
    expect(host.querySelector('.um-message-confirm--large')).toBeTruthy()

    const spaces = [...host.querySelectorAll<HTMLElement>('.um-space')]
    expect(spaces[0]!.classList.contains('um-space--small')).toBe(false)
    expect(spaces[0]!.style.gap).toBe('12px')
    expect(spaces[1]!.classList.contains('um-space--small')).toBe(false)
    expect(spaces[1]!.style.columnGap).toBe('8px')
    expect(spaces[1]!.style.rowGap).toBe('16px')
  })

  it('UTag 在 UForm 内满足 props.size > form.size > config.size > default', async () => {
    const formSize = ref<ComponentSize | undefined>(undefined)
    const tagSize = ref<ComponentSize | undefined>(undefined)

    const host = mount(() =>
      h(UForm, { size: formSize.value }, () => [h(UTag, { size: tagSize.value }, () => '表单标签')])
    )

    const tag = () => host.querySelector<HTMLElement>('.um-tag')!

    // 均未指定 -> 默认 default
    expect(tag().classList.contains('um-tag--default')).toBe(true)

    // 仅全局配置 -> 继承 config.size
    setConfig({ size: 'small' })
    await nextTick()
    expect(tag().classList.contains('um-tag--small')).toBe(true)

    // form.size 优先于 config.size
    formSize.value = 'large'
    await nextTick()
    expect(tag().classList.contains('um-tag--large')).toBe(true)

    // props.size 优先于 form.size 与 config.size
    tagSize.value = 'default'
    await nextTick()
    expect(tag().classList.contains('um-tag--default')).toBe(true)

    // 清除 props.size 与 form.size 后重新回落到 config.size
    tagSize.value = undefined
    formSize.value = undefined
    await nextTick()
    expect(tag().classList.contains('um-tag--small')).toBe(true)
  })
})
