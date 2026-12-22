// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h } from 'vue'

import { UAiApprovalBanner } from '..'
import type { ChatApprovalInteraction } from '../../../chat/types'
import type { AiApprovalBannerProps } from '../../../types'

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

function mountBanner(
  props: AiApprovalBannerProps & Record<string, unknown>,
  slots?: Record<string, (scope: any) => any>
) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render: () => h(UAiApprovalBanner, props, slots) })
  app.mount(host)
  return {
    host,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

const INTERACTIONS: ChatApprovalInteraction[] = [
  {
    id: 'rpc-1',
    kind: 'approval',
    callId: 'c1',
    payload: { approvalId: 'a1', toolName: 'bash', callId: 'c1', reason: '绑定调用的审批' }
  },
  {
    id: 'rpc-2',
    kind: 'approval',
    payload: { approvalId: 'a2', toolName: 'deploy', reason: '发布生产环境' }
  },
  { id: 'rpc-3', kind: 'approval', payload: { approvalId: 'a3', toolName: 'migrate' } }
]

describe('UAiApprovalBanner', () => {
  it('默认 filterUnlinked: true 过滤带 callId 的审批项，支持 interactions 与 approvals 别名', () => {
    const onlyLinked = mountBanner({ interactions: [INTERACTIONS[0]!] })
    expect(onlyLinked.host.querySelector('.u-ai-approval-banner')).toBeFalsy()
    onlyLinked.unmount()

    const { host, unmount } = mountBanner({ approvals: INTERACTIONS })
    const cards = host.querySelectorAll('.u-ai-approval-banner__card')
    expect(cards).toHaveLength(2)
    expect(cards[0]?.querySelector('.u-ai-approval-banner__reason')?.textContent?.trim()).toBe(
      '发布生产环境'
    )
    expect(cards[1]?.querySelector('.u-ai-approval-banner__reason')?.textContent?.trim()).toBe(
      'migrate'
    )
    unmount()
  })

  it('filterUnlinked: false 时全量展示，支持 loadingIds 防连点并正确触发 respond(id, approved)', () => {
    const onRespond = vi.fn()
    const { host, unmount } = mountBanner({
      interactions: INTERACTIONS,
      filterUnlinked: false,
      loadingIds: new Set(['rpc-3']),
      onRespond
    })

    const cards = host.querySelectorAll<HTMLElement>('.u-ai-approval-banner__card')
    expect(cards).toHaveLength(3)

    const btns0 = [...cards[0]!.querySelectorAll<HTMLElement>('button')]
    btns0.find((b) => b.textContent?.includes('批准'))!.click()
    expect(onRespond).toHaveBeenCalledWith('rpc-1', true)

    const btns1 = [...cards[1]!.querySelectorAll<HTMLElement>('button')]
    btns1.find((b) => b.textContent?.includes('拒绝'))!.click()
    expect(onRespond).toHaveBeenCalledWith('rpc-2', false)

    // rpc-3 处于 loadingIds，按钮显示 loading/disabled 态且点击不触发 respond
    const btns2 = [...cards[2]!.querySelectorAll<HTMLButtonElement>('button')]
    expect(btns2[0]?.classList.contains('is-loading')).toBe(true)
    expect(btns2[0]?.classList.contains('is-disabled')).toBe(true)
    expect(btns2[1]?.classList.contains('is-disabled')).toBe(true)
    btns2[0]!.click()
    btns2[1]!.click()
    expect(onRespond).toHaveBeenCalledTimes(2)
    unmount()
  })

  it('支持 #actions 与 #default 作用域插槽', () => {
    const onRespond = vi.fn()
    const withActions = mountBanner(
      { interactions: [INTERACTIONS[1]!], onRespond },
      {
        actions: (scope) =>
          h('button', { type: 'button', class: 'custom-approve', onClick: scope.approve }, '同意')
      }
    )
    withActions.host.querySelector<HTMLElement>('.custom-approve')!.click()
    expect(onRespond).toHaveBeenCalledWith('rpc-2', true)
    withActions.unmount()

    const withDefault = mountBanner(
      { interactions: [INTERACTIONS[1]!], onRespond },
      {
        default: (scope) =>
          h(
            'button',
            { type: 'button', class: 'custom-card', onClick: scope.reject },
            scope.item.payload.toolName
          )
      }
    )
    expect(withDefault.host.querySelector('.custom-card')?.textContent).toBe('deploy')
    withDefault.host.querySelector<HTMLElement>('.custom-card')!.click()
    expect(onRespond).toHaveBeenCalledWith('rpc-2', false)
    withDefault.unmount()
  })
})
