import { describe, expect, it } from 'vite-plus/test'
import { effectScope, nextTick, ref } from 'vue'

import { useOverlayPresence } from './use-overlay-presence'

function mount(initial: boolean, syncInitial = false) {
  const visible = ref(initial)
  const events: string[] = []
  const scope = effectScope()
  const api = scope.run(() => {
    return useOverlayPresence(visible, {
      syncInitial,
      onOpen: () => events.push('open'),
      onClose: () => events.push('close')
    })
  })!

  return {
    visible,
    events,
    overlayVisible: api.overlayVisible,
    contentVisible: api.contentVisible,
    onOverlayEnter: api.onOverlayEnter,
    onContentLeave: api.onContentLeave,
    stop: () => scope.stop()
  }
}

describe('useOverlayPresence', () => {
  it('初始关闭时遮罩和内容都关着，且不通知 close', () => {
    const ctx = mount(false)

    expect(ctx.overlayVisible.value).toBe(false)
    expect(ctx.contentVisible.value).toBe(false)
    expect(ctx.events).toEqual([])

    ctx.stop()
  })

  it('打开先点亮遮罩，进入后再点亮内容；关闭先通知再熄内容', async () => {
    const ctx = mount(true)

    expect(ctx.events).toEqual(['open'])
    expect(ctx.overlayVisible.value).toBe(true)
    expect(ctx.contentVisible.value).toBe(false)

    ctx.onOverlayEnter()
    expect(ctx.contentVisible.value).toBe(true)

    ctx.visible.value = false
    await nextTick()
    expect(ctx.events).toEqual(['open', 'close'])
    expect(ctx.contentVisible.value).toBe(false)
    expect(ctx.overlayVisible.value).toBe(true)

    ctx.onContentLeave()
    expect(ctx.overlayVisible.value).toBe(false)

    ctx.visible.value = true
    await nextTick()
    expect(ctx.events).toEqual(['open', 'close', 'open'])
    expect(ctx.overlayVisible.value).toBe(true)
    expect(ctx.contentVisible.value).toBe(false)

    ctx.stop()
  })

  it('syncInitial 按当前值同时初始化，打开副作用等到下一次变化', async () => {
    const opened = mount(true, true)

    expect(opened.events).toEqual([])
    expect(opened.overlayVisible.value).toBe(true)
    expect(opened.contentVisible.value).toBe(true)

    opened.visible.value = false
    await nextTick()
    expect(opened.events).toEqual(['close'])
    expect(opened.contentVisible.value).toBe(false)
    expect(opened.overlayVisible.value).toBe(true)

    opened.stop()

    const closed = mount(false, true)
    expect(closed.events).toEqual([])
    expect(closed.overlayVisible.value).toBe(false)
    expect(closed.contentVisible.value).toBe(false)

    closed.visible.value = true
    await nextTick()
    expect(closed.events).toEqual(['open'])
    expect(closed.overlayVisible.value).toBe(true)
    expect(closed.contentVisible.value).toBe(false)

    closed.stop()
  })
})
