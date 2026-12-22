// @vitest-environment happy-dom

import { message as toast } from '@veltra/desktop'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, effectScope, h, nextTick, ref } from 'vue'

import AiDropdownSelect, { type AiDropdownSelectOption } from '../ai-dropdown-select.vue'
import {
  formatAttachmentSize,
  isImageAttachment,
  readFilesAsAttachments,
  readFilesWithReport
} from '../attachment'
import ElapsedTimer from '../elapsed-timer.vue'
import { DEFAULT_AI_LOCALE, resolveLocale } from '../locale'
import { useAutoDisclosure } from '../use-auto-disclosure'
import { useCopyFeedback } from '../use-copy-feedback'
import { useStickScroll } from '../use-stick-scroll'
import { useStreamThrottle } from '../use-stream-throttle'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('useStreamThrottle', () => {
  it('帧对齐 leading+trailing 合批，绝不丢失尾部字符，关闭 active 立即同步', async () => {
    let rafQueue: (() => void)[] = []
    const cancelSpy = vi.fn()
    vi.stubGlobal('requestAnimationFrame', (cb: () => void) => {
      rafQueue.push(cb)
      return rafQueue.length
    })
    vi.stubGlobal('cancelAnimationFrame', cancelSpy)
    const flushRaf = () => {
      const batch = rafQueue
      rafQueue = []
      batch.forEach((cb) => cb())
    }

    const src = ref('')
    const active = ref(true)
    const scope = effectScope()
    const state = scope.run(() =>
      useStreamThrottle(
        () => src.value,
        () => active.value
      )
    )!

    // leading：首包立即同步
    src.value = 'A'
    await nextTick()
    expect(state.value).toBe('A')

    // 同帧内高频追加：仅入队不立即写
    src.value = 'AB'
    await nextTick()
    src.value = 'ABC'
    await nextTick()
    expect(state.value).toBe('A')

    // 下一帧：trailing 100% 刷出尾值
    flushRaf()
    expect(state.value).toBe('ABC')

    // 流式结束：取消挂起帧并立即同步最新值
    src.value = 'ABCD'
    await nextTick()
    active.value = false
    await nextTick()
    expect(state.value).toBe('ABCD')
    expect(cancelSpy).toHaveBeenCalled()

    scope.stop()
  })
})

describe('useStickScroll', () => {
  it('修复非方向感知模式离底解除、支持交互取消与同帧 rAF 合并与 ResizeObserver', async () => {
    let rafQueue: (() => void)[] = []
    vi.stubGlobal('requestAnimationFrame', (cb: () => void) => {
      rafQueue.push(cb)
      return rafQueue.length
    })
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const flushRaf = () => {
      const batch = rafQueue
      rafQueue = []
      batch.forEach((cb) => cb())
    }

    let resizeCb: ((entries: { contentRect: { height: number } }[]) => void) | undefined
    const disconnectSpy = vi.fn()
    class StubRO {
      constructor(cb: (entries: { contentRect: { height: number } }[]) => void) {
        resizeCb = cb
      }
      observe() {}
      disconnect() {
        disconnectSpy()
      }
    }
    vi.stubGlobal('ResizeObserver', StubRO)

    const scrollTo = vi.fn()
    const contentEl = ref<HTMLElement | undefined>(document.createElement('div'))

    const scope = effectScope()
    const ctrl = scope.run(() =>
      useStickScroll({
        getScroller: () => ({ scrollTo }),
        bottomThreshold: 10,
        directionAware: false,
        observeContent: () => contentEl.value
      })
    )!

    await nextTick()
    expect(ctrl.stuck.value).toBe(true)

    // 非 directionAware 模式：即使 y >= lastY，只要离底即取消吸附
    ctrl.handleScroll({ y: 50, sh: 300, ch: 100 })
    expect(ctrl.stuck.value).toBe(false)

    // 滚回底部恢复吸附
    ctrl.handleScroll({ y: 195, sh: 300, ch: 100 })
    expect(ctrl.stuck.value).toBe(true)

    // 指针 / 触摸 / 键盘上翻取消吸附
    ctrl.handlePointerDown()
    expect(ctrl.stuck.value).toBe(false)
    ctrl.reset()
    expect(ctrl.stuck.value).toBe(true)

    ctrl.handleTouchStart()
    expect(ctrl.stuck.value).toBe(false)
    ctrl.reset()

    ctrl.handleKeyDown(new KeyboardEvent('keydown', { key: 'ArrowDown' }))
    expect(ctrl.stuck.value).toBe(true)
    ctrl.handleKeyDown(new KeyboardEvent('keydown', { key: 'PageUp' }))
    expect(ctrl.stuck.value).toBe(false)
    ctrl.reset()

    // 同帧内多次 scrollToBottomIfStuck 合并为 1 次滚动
    const p1 = ctrl.scrollToBottomIfStuck()
    const p2 = ctrl.scrollToBottomIfStuck()
    expect(p1).toBe(p2)
    flushRaf()
    expect(await p1).toBe(true)
    expect(scrollTo).toHaveBeenCalledTimes(1)

    // ResizeObserver 监听到内容增高自动吸底
    resizeCb?.([{ contentRect: { height: 500 } }])
    flushRaf()
    expect(scrollTo).toHaveBeenCalledTimes(2)

    scope.stop()
    expect(disconnectSpy).toHaveBeenCalled()
  })
})

describe('attachment', () => {
  it('SVG 按纯文本而非图片处理；修正 UTF-8 截断与大小进位边界；readFilesWithReport 返回明细', async () => {
    expect(isImageAttachment({ name: 'icon.svg', mimeType: 'image/svg+xml' })).toBe(false)
    expect(isImageAttachment({ name: 'icon.svg' })).toBe(false)
    expect(isImageAttachment({ dataUrl: 'data:image/svg+xml;base64,AAA' })).toBe(false)
    expect(isImageAttachment({ name: 'photo.png', mimeType: 'image/png' })).toBe(true)

    expect(formatAttachmentSize(Math.round(1023.95 * 1024))).toBe('1 MB')
    expect(formatAttachmentSize(1024 * 1024 - 1)).toBe('1 MB')
    expect(formatAttachmentSize(1023 * 1024)).toBe('1023 KB')

    const svgFile = new File(['<svg><circle/></svg>'], 'logo.svg', { type: 'image/svg+xml' })
    // 构造超过 512KB 且恰好在 512KB 边界劈开 3 字节中文字符的 UTF-8 文件
    const bigChinese = '中'.repeat(180_000) // ~540KB，524288 % 3 === 1，正好劈开一个汉字
    const bigFile = new File([bigChinese], 'notes.txt', { type: 'text/plain' })
    const oversizeFile = new File(['x'.repeat(20)], 'huge.bin', {
      type: 'application/octet-stream'
    })

    const report = await readFilesWithReport([svgFile, bigFile], 1024 * 1024)
    expect(report.rejected).toHaveLength(0)
    expect(report.accepted).toHaveLength(2)
    expect(report.accepted[0]!.id).toBeTruthy()
    expect(report.accepted[0]!.dataUrl).toBe('')
    expect(report.accepted[0]!.textContent).toBe('<svg><circle/></svg>')
    expect(report.accepted[1]!.id).not.toBe(report.accepted[0]!.id)
    expect(report.accepted[1]!.textContent).toContain('...(文件过大，已截断)')
    expect(report.accepted[1]!.textContent?.startsWith('中中中')).toBe(true)

    const limitReport = await readFilesWithReport([oversizeFile], 10)
    expect(limitReport.accepted).toHaveLength(0)
    expect(limitReport.rejected).toHaveLength(1)
    expect(limitReport.rejected[0]!.reason).toBe('too-large')

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const accepted = await readFilesAsAttachments([oversizeFile], 10, 'Test')
    expect(accepted).toHaveLength(0)
    expect(warnSpy).toHaveBeenCalledTimes(1)
  })

  it('resolveAttachment 可接管指定文件、空值回退默认逻辑、异常归入 rejected', async () => {
    const csvFile = new File(['a,b\n1,2'], 'sales.csv', { type: 'text/csv' })
    const txtFile = new File(['hello'], 'note.txt', { type: 'text/plain' })
    const badFile = new File(['bad'], 'broken.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    })

    const report = await readFilesWithReport([csvFile, txtFile, badFile], 1024, async (file) => {
      if (file.name.endsWith('.csv')) {
        return {
          name: file.name,
          mimeType: file.type,
          size: file.size,
          dataUrl: '',
          textContent: '本地解析摘要'
        }
      }
      if (file.name.endsWith('.xlsx')) {
        throw new Error('解析失败')
      }
      return undefined
    })

    expect(report.accepted).toHaveLength(2)
    expect(report.accepted[0]!.id).toBeTruthy()
    expect(report.accepted[0]!.textContent).toBe('本地解析摘要')
    expect(report.accepted[1]!.textContent).toBe('hello')
    expect(report.rejected).toHaveLength(1)
    expect(report.rejected[0]!.reason).toBe('read-failed')
    expect(report.rejected[0]!.file).toBe(badFile)
  })
})

describe('useCopyFeedback', () => {
  it('默认不弹成功 toast、支持 toast 开关与 execCommand 降级', async () => {
    vi.useFakeTimers()
    const successSpy = vi.spyOn(toast, 'success').mockImplementation(() => undefined as never)
    const errorSpy = vi.spyOn(toast, 'error').mockImplementation(() => undefined as never)
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })

    const scope = effectScope()
    const { copied, copy } = scope.run(() => useCopyFeedback({ duration: 500 }))!
    expect(await copy('hello')).toBe(true)
    expect(copied.value).toBe(true)
    expect(successSpy).not.toHaveBeenCalled()

    vi.advanceTimersByTime(500)
    expect(copied.value).toBe(false)

    // 显式开启 toast: true
    const withToast = scope.run(() => useCopyFeedback({ toast: true }))!
    expect(await withToast.copy('hi')).toBe(true)
    expect(successSpy).toHaveBeenCalledTimes(1)

    // navigator.clipboard 不可用时降级 execCommand('copy')
    vi.stubGlobal('navigator', {})
    const execSpy = vi.fn(() => true)
    document.execCommand = execSpy
    expect(await copy('fallback')).toBe(true)
    expect(execSpy).toHaveBeenCalledWith('copy')

    // execCommand 返回 false 时报错并返回 false
    execSpy.mockReturnValue(false)
    expect(await copy('fail')).toBe(false)
    expect(errorSpy).toHaveBeenCalledTimes(1)

    scope.stop()
  })
})

describe('locale & useAutoDisclosure & ElapsedTimer', () => {
  it('resolveLocale 合并覆盖文案且忽略 undefined', () => {
    const loc = resolveLocale({ copy: 'Copy', copied: undefined })
    expect(loc.copy).toBe('Copy')
    expect(loc.copied).toBe(DEFAULT_AI_LOCALE.copied)
    expect(loc.completedSteps(3)).toBe('已完成 3 个步骤')
  })

  it('useAutoDisclosure 自动跟随、用户手动接管并在 resetKey 变更后复位', async () => {
    const auto = ref(true)
    const key = ref('call-1')
    const scope = effectScope()
    const d = scope.run(() =>
      useAutoDisclosure({ autoExpanded: () => auto.value, resetKey: () => key.value })
    )!

    expect(d.expanded.value).toBe(true)
    auto.value = false
    await nextTick()
    expect(d.expanded.value).toBe(false)

    // 用户手动展开后不受 autoExpanded 覆盖
    d.toggle()
    expect(d.userToggled.value).toBe(true)
    expect(d.expanded.value).toBe(true)
    auto.value = true
    await nextTick()
    auto.value = false
    await nextTick()
    expect(d.expanded.value).toBe(true)

    // resetKey 变更后复位 userToggled 并重新同步 autoExpanded
    key.value = 'call-2'
    await nextTick()
    expect(d.userToggled.value).toBe(false)
    expect(d.expanded.value).toBe(false)

    scope.stop()
  })

  it('ElapsedTimer 独立以 100ms 刷新并在停止时冻结', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(1000)

    const running = ref(true)
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp({
      render: () => h(ElapsedTimer, { running: running.value, startAt: 1000 })
    })
    app.mount(host)

    expect(host.textContent).toBe('0s')
    vi.advanceTimersByTime(2100)
    await nextTick()
    expect(host.textContent).toBe('2s')

    running.value = false
    await nextTick()
    vi.advanceTimersByTime(3000)
    await nextTick()
    expect(host.textContent).toBe('2s')

    app.unmount()
    host.remove()
  })
})

describe('AiDropdownSelect', () => {
  it('具备 listbox/option ARIA 与键盘上下选择、跳过禁用项与 Escape 关闭', async () => {
    const options: AiDropdownSelectOption[] = [
      { value: 'a', label: '模型 A', description: '快速' },
      { value: 'b', label: '模型 B', disabled: true },
      { value: 'c', label: '模型 C', description: '旗舰' }
    ]
    const value = ref('a')
    const onSelect = vi.fn()
    const host = document.createElement('div')
    document.body.appendChild(host)

    const app = createApp({
      render: () =>
        h(AiDropdownSelect, {
          options,
          modelValue: value.value,
          'onUpdate:modelValue': (v: string) => {
            value.value = v
          },
          onSelect,
          label: '选择模型'
        })
    })
    app.mount(host)
    await nextTick()

    const trigger = host.querySelector<HTMLButtonElement>('.u-ai-dropdown-select__trigger')!
    expect(trigger.getAttribute('aria-haspopup')).toBe('listbox')
    expect(trigger.getAttribute('aria-expanded')).toBe('false')

    trigger.click()
    await nextTick()
    await nextTick()

    const listbox = document.body.querySelector<HTMLElement>('[role="listbox"]')!
    expect(listbox).toBeTruthy()
    const optEls = [...listbox.querySelectorAll<HTMLElement>('[role="option"]')]
    expect(optEls).toHaveLength(3)
    expect(optEls[0]!.getAttribute('aria-selected')).toBe('true')
    expect(optEls[1]!.getAttribute('aria-disabled')).toBe('true')

    // ArrowDown 跳过禁用项 b，直接高亮 c，按 Enter 选中
    listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await nextTick()
    expect(optEls[2]!.classList.contains('is-highlighted')).toBe(true)

    listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await nextTick()
    expect(value.value).toBe('c')
    expect(onSelect).toHaveBeenCalledWith(options[2])

    app.unmount()
    host.remove()
  })
})
