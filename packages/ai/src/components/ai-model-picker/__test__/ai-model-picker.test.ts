// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, ref } from 'vue'

import { UAiModelPicker } from '..'
import type { ChatModel } from '../../../providers'

let warnSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  const injectionWarnings = warnSpy.mock.calls.filter((args) =>
    args.some(
      (arg) => typeof arg === 'string' && (arg.includes('injection') || arg.includes('AiChatDIKey'))
    )
  )
  expect(injectionWarnings).toEqual([])
  warnSpy.mockRestore()
})

const PLAIN_MODELS: ChatModel[] = [
  { id: 'gpt-4o', label: 'GPT-4o', description: '通用多模态旗舰模型' },
  { id: 'o3-mini', label: 'o3-mini', description: '轻量推理模型' }
]

const REASONING_MODELS: ChatModel[] = [
  {
    id: 'gemini-helium',
    label: 'Gemini Helium',
    description: '4 档推理（含关闭档）',
    defaultReasoningLevel: 'extra',
    reasoningLevels: [
      { value: '', label: 'Off' },
      { value: 'low', label: 'Low' },
      { value: 'high', label: 'High' },
      { value: 'extra', label: 'Extra' }
    ]
  },
  {
    id: 'veltra-pro',
    label: 'Veltra Pro',
    description: '2 档推理切换',
    defaultReasoningLevel: 'high',
    reasoningLevels: [
      { value: 'low', label: '快速' },
      { value: 'high', label: '深度' }
    ]
  },
  { id: 'veltra-lite', label: 'Veltra Lite', description: '无推理等级' }
]

describe('UAiModelPicker', () => {
  it('models 为空时不渲染触发器', () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp({ render: () => h(UAiModelPicker, { models: [] }) })
    app.mount(host)

    expect(host.querySelector('.u-ai-model-picker__trigger')).toBeFalsy()
    app.unmount()
    host.remove()
  })

  it('无推理等级的模型直接展开模型列表，支持 v-model、description、change 与键盘导航', async () => {
    const current = ref<string>('gpt-4o')
    const onChange = vi.fn()
    const host = document.createElement('div')
    document.body.appendChild(host)

    const app = createApp({
      render: () =>
        h(UAiModelPicker, {
          models: PLAIN_MODELS,
          modelValue: current.value,
          'onUpdate:modelValue': (val: string | undefined) => {
            if (val !== undefined) current.value = val
          },
          onChange
        })
    })
    app.mount(host)

    const trigger = host.querySelector<HTMLElement>('.u-ai-model-picker__trigger')!
    expect(trigger.textContent).toContain('GPT-4o')
    expect(trigger.getAttribute('aria-haspopup')).toBe('listbox')

    trigger.click()
    await vi.waitFor(() => {
      expect(document.body.querySelector('.u-ai-model-picker__panel')).toBeTruthy()
    })

    const panel = document.body.querySelector('.u-ai-model-picker__panel')!
    const listbox = panel.querySelector<HTMLElement>('[role="listbox"]')!
    expect(listbox).toBeTruthy()
    const descs = [...panel.querySelectorAll('.u-ai-model-picker__option-desc')].map(
      (el) => el.textContent
    )
    expect(descs).toEqual(['通用多模态旗舰模型', '轻量推理模型'])

    const options = [...panel.querySelectorAll<HTMLElement>('[role="option"]')]
    expect(options[0]?.classList.contains('is-active')).toBe(true)

    listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await nextTick()
    listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await nextTick()

    expect(current.value).toBe('o3-mini')
    expect(onChange).toHaveBeenCalledWith('o3-mini', PLAIN_MODELS[1])
    expect(trigger.textContent).toContain('o3-mini')

    app.unmount()
    host.remove()
  })

  it('带推理等级时默认打开卡片滑块，段数随模型动态变化并支持关闭推理档位', async () => {
    const currentModel = ref<string>('gemini-helium')
    const currentReasoning = ref<string | undefined>('extra')
    const onReasoningChange = vi.fn()
    const host = document.createElement('div')
    document.body.appendChild(host)

    const app = createApp({
      render: () =>
        h(UAiModelPicker, {
          models: REASONING_MODELS,
          modelValue: currentModel.value,
          reasoningLevel: currentReasoning.value,
          'onUpdate:modelValue': (val: string | undefined) => {
            if (val !== undefined) currentModel.value = val
          },
          'onUpdate:reasoningLevel': (val: string | undefined) => {
            currentReasoning.value = val
          },
          onReasoningChange
        })
    })
    app.mount(host)

    const trigger = host.querySelector<HTMLElement>('.u-ai-model-picker__trigger')!
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
    expect(trigger.textContent).toContain('Gemini Helium')
    expect(trigger.textContent).toContain('Extra')

    trigger.click()
    await vi.waitFor(() => {
      expect(document.body.querySelector('.u-ai-model-picker__card')).toBeTruthy()
    })

    const panel = document.body.querySelector('.u-ai-model-picker__panel')!
    // 4 档模型渲染 4 个圆点刻度
    expect(panel.querySelectorAll('.u-slider__tick')).toHaveLength(4)
    expect(panel.querySelector('.u-ai-reasoning-particles')).toBeTruthy()
    expect(panel.querySelector('.u-ai-model-picker__level-label')?.textContent?.trim()).toBe(
      'Extra'
    )

    // 切到最左侧关闭推理档位（value: ''）
    const sliderThumb = panel.querySelector<HTMLElement>('[role="slider"]')!
    sliderThumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
    await nextTick()
    expect(currentReasoning.value).toBe('')
    expect(panel.querySelector('.u-ai-reasoning-particles')).toBeNull()
    expect(onReasoningChange).toHaveBeenCalledWith('', REASONING_MODELS[0]!.reasoningLevels![0])
    expect(panel.querySelector('.u-ai-model-picker__level-label')?.textContent?.trim()).toBe('Off')
    expect(panel.querySelector('.u-ai-model-picker__slider')?.classList.contains('is-off')).toBe(
      true
    )

    // 点击模型名打开独立气泡弹框（与外层滑块卡片为两个独立浮层），切换至 2 档模型后外层保持打开并更新段数
    panel.querySelector<HTMLButtonElement>('.u-ai-model-picker__model-btn')!.click()
    await vi.waitFor(() => {
      expect(document.body.querySelector('.u-ai-model-picker__list-panel')).toBeTruthy()
    })

    const listPanel = document.body.querySelector('.u-ai-model-picker__list-panel')!
    expect(listPanel).not.toBe(panel)
    expect(panel.contains(listPanel)).toBe(false)

    // 在嵌套气泡内按 Escape 仅关闭内层列表，保留外层滑块卡片
    listPanel
      .querySelector<HTMLElement>('[role="listbox"]')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await vi.waitFor(() => {
      expect(document.body.querySelector('.u-ai-model-picker__list-panel')).toBeFalsy()
    })
    expect(document.body.querySelector('.u-ai-model-picker__card')).toBeTruthy()

    // 重新打开独立气泡并切换至 2 档模型（通过真实 mousedown+click 序列验证外层 click-outside 不误关）
    panel.querySelector<HTMLButtonElement>('.u-ai-model-picker__model-btn')!.click()
    await vi.waitFor(() => {
      expect(document.body.querySelector('.u-ai-model-picker__list-panel')).toBeTruthy()
    })
    const reopenedList = document.body.querySelector('.u-ai-model-picker__list-panel')!
    const options = [...reopenedList.querySelectorAll<HTMLElement>('[role="option"]')]
    expect(options).toHaveLength(3)
    options[1]!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    options[1]!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await vi.waitFor(() => {
      expect(document.body.querySelector('.u-ai-model-picker__list-panel')).toBeFalsy()
    })

    expect(currentModel.value).toBe('veltra-pro')
    expect(currentReasoning.value).toBe('high')
    expect(document.body.querySelector('.u-ai-model-picker__card')).toBeTruthy()
    expect(panel.querySelectorAll('.u-slider__tick')).toHaveLength(2)
    expect(panel.querySelector('.u-ai-reasoning-particles')).toBeTruthy()

    // 点击完全外部区域同时关闭内外层气泡（重新打开后测）
    panel.querySelector<HTMLButtonElement>('.u-ai-model-picker__model-btn')!.click()
    await vi.waitFor(() => {
      expect(document.body.querySelector('.u-ai-model-picker__list-panel')).toBeTruthy()
    })
    const listBeforeSwitchLite = document.body.querySelector('.u-ai-model-picker__list-panel')!
    const liteOption = listBeforeSwitchLite.querySelectorAll<HTMLElement>('[role="option"]')[2]!
    liteOption.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    liteOption.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await vi.waitFor(() => {
      expect(document.body.querySelector('.u-ai-model-picker__panel')).toBeFalsy()
    })
    expect(currentModel.value).toBe('veltra-lite')
    expect(currentReasoning.value).toBeUndefined()

    app.unmount()
    host.remove()
  })

  it('无选中项时展示 placeholder，disabled 状态下禁用触发器', async () => {
    const onChange = vi.fn()
    const host = document.createElement('div')
    document.body.appendChild(host)

    const app = createApp({
      render: () =>
        h(UAiModelPicker, {
          models: PLAIN_MODELS,
          placeholder: '请选择模型',
          disabled: true,
          onChange
        })
    })
    app.mount(host)

    const trigger = host.querySelector<HTMLButtonElement>('.u-ai-model-picker__trigger')!
    expect(trigger.textContent).toContain('请选择模型')
    expect(trigger.disabled).toBe(true)
    expect(trigger.classList.contains('is-disabled')).toBe(true)

    trigger.click()
    await nextTick()
    expect(document.body.querySelector('.u-ai-model-picker__panel')).toBeFalsy()
    expect(onChange).not.toHaveBeenCalled()

    app.unmount()
    host.remove()
  })
})
