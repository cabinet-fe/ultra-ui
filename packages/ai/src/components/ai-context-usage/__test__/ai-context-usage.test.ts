// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick } from 'vue'

import { UAiContextUsage } from '..'
import type { AiContextUsageProps } from '../../../types'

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

function mountUsage(props: AiContextUsageProps, slots?: Record<string, (scope: any) => any>) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render: () => h(UAiContextUsage, props, slots) })
  app.mount(host)

  return {
    host,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

async function openPanel(host: HTMLElement) {
  const trigger = host.querySelector<HTMLElement>('.u-ai-context-usage__trigger')!
  trigger.click()
  await nextTick()
  await nextTick()
  const panel = document.body.querySelector('.u-ai-context-usage__panel')
  const rows: Record<string, string> = {}
  panel?.querySelectorAll('.u-ai-context-usage__row').forEach((row) => {
    const label = row.querySelector('.u-ai-context-usage__label')?.textContent?.trim() ?? ''
    rows[label] = row.querySelector('.u-ai-context-usage__value')?.textContent?.trim() ?? ''
  })
  return { panel, rows }
}

describe('UAiContextUsage', () => {
  it('usage 为 null 或 undefined 时不渲染 DOM', () => {
    const m1 = mountUsage({ usage: null })
    expect(m1.host.querySelector('.u-ai-context-usage__trigger')).toBeFalsy()
    m1.unmount()

    const m2 = mountUsage({})
    expect(m2.host.querySelector('.u-ai-context-usage__trigger')).toBeFalsy()
    m2.unmount()
  })

  it('点击触发器展开，支持超窗真实占比与 >=80% warning / >=95% danger 分级着色', async () => {
    // 无 contextWindow
    const noWin = mountUsage({
      usage: { promptTokens: 500, completionTokens: 200, totalTokens: 700 },
      lastRequestUsage: { promptTokens: 500, completionTokens: 200, totalTokens: 700 }
    })
    const emptyRing = noWin.host.querySelector('.u-ai-context-usage__ring-value')!
    expect(emptyRing.getAttribute('stroke-dasharray')).toBe('0 100')
    expect(emptyRing.getAttribute('stroke-linecap')).toBeNull()
    const noWinPanel = await openPanel(noWin.host)
    expect(noWinPanel.panel?.querySelector('.u-ai-context-usage__header')).toBeFalsy()
    noWin.unmount()

    // 85% -> warning
    const warning = mountUsage({
      usage: { promptTokens: 8000, completionTokens: 500, totalTokens: 8500 },
      lastRequestUsage: { promptTokens: 8000, completionTokens: 500, totalTokens: 8500 },
      contextWindow: 10000
    })
    const warnRing = warning.host.querySelector('.u-ai-context-usage__ring-value')!
    expect(warnRing.getAttribute('stroke-dasharray')).toBe('85 100')
    expect(warnRing.classList.contains('is-warning')).toBe(true)
    expect(warnRing.classList.contains('is-danger')).toBe(false)
    warning.unmount()

    // 超窗 117% -> 圆环钳位 100 100，文字显示真实占比 117%，状态 is-danger
    const overflow = mountUsage({
      usage: { promptTokens: 10000, completionTokens: 1700, totalTokens: 11700 },
      lastRequestUsage: { promptTokens: 10000, completionTokens: 1700, totalTokens: 11700 },
      contextWindow: 10000
    })
    const overflowRing = overflow.host.querySelector('.u-ai-context-usage__ring-value')!
    expect(overflowRing.getAttribute('stroke-dasharray')).toBe('100 100')
    expect(overflowRing.classList.contains('is-danger')).toBe(true)
    const overflowPanel = await openPanel(overflow.host)
    expect(
      overflowPanel.panel?.querySelector('.u-ai-context-usage__percent')?.textContent?.trim()
    ).toBe('117% 已使用')
    expect(
      overflowPanel.panel?.querySelector('.u-ai-context-usage__window-text')?.textContent?.trim()
    ).toBe('11.7K / 10K tokens')
    overflow.unmount()
  })

  it('detail 开关控制缓存命中/未命中/写入明细显示与 K/M 缩写', async () => {
    const usage = {
      promptTokens: 800,
      completionTokens: 700,
      totalTokens: 1500,
      cacheHitTokens: 1000,
      cacheMissTokens: 1_500_000,
      cacheCreationTokens: 2500
    }

    const compact = mountUsage({ usage, detail: false })
    const compactRows = (await openPanel(compact.host)).rows
    expect(compactRows['总计']).toBe('1.5K')
    expect(compactRows['输入']).toBe('800')
    expect(compactRows['输出']).toBe('700')
    expect(compactRows['缓存命中率']).toBeUndefined()
    expect(compactRows['缓存命中']).toBeUndefined()
    expect(compactRows['缓存未命中']).toBeUndefined()
    expect(compactRows['缓存写入']).toBeUndefined()
    compact.unmount()

    const detailed = mountUsage({ usage, detail: true })
    const detailRows = (await openPanel(detailed.host)).rows
    expect(detailRows['缓存命中率']).toBe('100%')
    expect(detailRows['缓存命中']).toBe('1K')
    expect(detailRows['缓存未命中']).toBe('1.5M')
    expect(detailRows['缓存写入']).toBe('2.5K')
    detailed.unmount()

    // 正常命中率计算：600 / 800 = 75%
    const partialCache = mountUsage({
      usage: { promptTokens: 800, completionTokens: 200, totalTokens: 1000, cacheHitTokens: 600 },
      detail: true
    })
    const partialRows = (await openPanel(partialCache.host)).rows
    expect(partialRows['缓存命中率']).toBe('75%')
    partialCache.unmount()
  })

  it('支持 #default 作用域插槽自定义明细面板', async () => {
    const usage = { promptTokens: 200, completionTokens: 100, totalTokens: 300 }
    const lastRequestUsage = { promptTokens: 200, completionTokens: 100, totalTokens: 300 }
    const { host, unmount } = mountUsage(
      { usage, lastRequestUsage, contextWindow: 1000 },
      {
        default: (scope) =>
          h(
            'div',
            { class: 'custom-usage-panel' },
            `${scope.contextText}|rows:${scope.rows.length}|pct:${scope.contextPercent}`
          )
      }
    )

    const { panel } = await openPanel(host)
    expect(panel?.querySelector('.u-ai-context-usage__list')).toBeFalsy()
    expect(panel?.querySelector('.custom-usage-panel')?.textContent).toBe(
      '300 / 1K tokens|rows:3|pct:30'
    )
    unmount()
  })
})
