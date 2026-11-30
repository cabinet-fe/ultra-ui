// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick, ref, withDirectives } from 'vue'

import { vLoading } from '../directive'

const CONTAINER_CLS = 'u-loading__container'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** fade 进出场过渡落定：退场节点卸载 */
const settleTransition = async () => {
  await nextTick()
  await sleep(50)
}

/** 宿主内容：`text` 为文本子节点，`version` 驱动重复更新 */
function mountHost(options: { text?: boolean; initial?: boolean; type?: 'bars' } = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)

  const loading = ref(options.initial ?? true)
  const text = ref('加载前')
  const version = ref(0)

  const app = createApp({
    render() {
      const content = options.text
        ? text.value
        : [h('span', { class: 'content' }, `内容 ${version.value}`)]
      return withDirectives(h('div', { class: 'zone' }, content), [
        [vLoading, loading.value, options.type]
      ])
    }
  })
  app.mount(host)

  return {
    zone: host.querySelector<HTMLElement>('.zone')!,
    loading,
    text,
    version,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('vLoading', () => {
  it('值为 true 时补容器类并挂载遮罩，原有内容保留', () => {
    const { zone, unmount } = mountHost()

    try {
      expect(zone.classList.contains(CONTAINER_CLS)).toBe(true)
      expect(zone.querySelector('.u-loading')).toBeTruthy()
      expect(zone.textContent).toContain('内容 0')
    } finally {
      unmount()
    }
  })

  it('值为 false 时不挂载遮罩、不加容器类', () => {
    const { zone, unmount } = mountHost({ initial: false })

    try {
      expect(zone.classList.contains(CONTAINER_CLS)).toBe(false)
      expect(zone.querySelector('.u-loading')).toBeNull()
    } finally {
      unmount()
    }
  })

  it('值为 true 期间的重复更新不叠加遮罩', async () => {
    const { zone, version, unmount } = mountHost()

    try {
      version.value = 1
      await nextTick()
      version.value = 2
      await nextTick()

      expect(zone.querySelectorAll('.u-loading')).toHaveLength(1)
      expect(zone.textContent).toContain('内容 2')
    } finally {
      unmount()
    }
  })

  it('加载期间宿主的文本子节点变化后遮罩仍在', async () => {
    const { zone, text, unmount } = mountHost({ text: true })

    try {
      expect(zone.querySelector('.u-loading')).toBeTruthy()

      text.value = '加载中'
      await nextTick()
      expect(zone.textContent).toContain('加载中')
      expect(zone.querySelector('.u-loading')).toBeTruthy()

      text.value = '仍在加载'
      await nextTick()
      expect(zone.querySelectorAll('.u-loading')).toHaveLength(1)
      expect(zone.classList.contains(CONTAINER_CLS)).toBe(true)
    } finally {
      unmount()
    }
  })

  it('值变为 false 后移除容器类与遮罩，再次为 true 重新挂载', async () => {
    const { zone, loading, unmount } = mountHost()

    try {
      loading.value = false
      await nextTick()
      // 容器类立即移除；遮罩节点等退场过渡落定后卸载
      expect(zone.classList.contains(CONTAINER_CLS)).toBe(false)
      await settleTransition()
      expect(zone.querySelector('.u-loading')).toBeNull()

      loading.value = true
      await nextTick()
      expect(zone.classList.contains(CONTAINER_CLS)).toBe(true)
      expect(zone.querySelectorAll('.u-loading')).toHaveLength(1)
    } finally {
      unmount()
    }
  })

  it('遮罩挂载期间卸载宿主不残留容器类与节点', async () => {
    const { zone, unmount } = mountHost()
    const mask = zone.querySelector('.u-loading')

    unmount()
    await settleTransition()

    expect(zone.classList.contains(CONTAINER_CLS)).toBe(false)
    expect(zone.querySelector('.u-loading')).toBeNull()
    expect(mask?.isConnected).toBe(false)
    expect(document.body.querySelectorAll('.u-loading')).toHaveLength(0)
  })

  it('指令参数作为遮罩形态透传，缺省为 dual-ring', () => {
    const typed = mountHost({ type: 'bars' })
    try {
      expect(typed.zone.querySelector('.u-loading__bars')).toBeTruthy()
      expect(typed.zone.querySelector('.u-loading__dual-ring')).toBeNull()
    } finally {
      typed.unmount()
    }

    const plain = mountHost()
    try {
      expect(plain.zone.querySelector('.u-loading__dual-ring')).toBeTruthy()
    } finally {
      plain.unmount()
    }
  })
})
