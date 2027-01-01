import { describe, expect, it } from 'vite-plus/test'
import { effectScope, nextTick, ref } from 'vue'

import { useOverlayPresence } from '../use-overlay-presence'

function mount(initial: boolean, syncInitial = false) {
  const visible = ref(initial)
  const events: string[] = []
  const scope = effectScope()
  const api = scope.run(() => {
    return useOverlayPresence(visible, {
      syncInitial,
      onOpen: () => events.push('open'),
      onClose: () => events.push('close'),
      onClosed: () => events.push('closed')
    })
  })!

  return {
    visible,
    events,
    overlayVisible: api.overlayVisible,
    contentVisible: api.contentVisible,
    onOverlayEnter: api.onOverlayEnter,
    onContentLeave: api.onContentLeave,
    onOverlayLeave: api.onOverlayLeave,
    stop: () => scope.stop()
  }
}

/** 打开并等遮罩进入：内容点亮 */
async function openAndEnter(ctx: ReturnType<typeof mount>) {
  ctx.onOverlayEnter()
  await nextTick()
}

/** 完整关闭：内容离场 -> 遮罩离场 -> closed */
async function closeFully(ctx: ReturnType<typeof mount>) {
  ctx.visible.value = false
  await nextTick()
  ctx.onContentLeave()
  ctx.onOverlayLeave()
}

describe('useOverlayPresence', () => {
  it('初始关闭时遮罩和内容都关着，且不通知 close', () => {
    const ctx = mount(false)

    expect(ctx.overlayVisible.value).toBe(false)
    expect(ctx.contentVisible.value).toBe(false)
    expect(ctx.events).toEqual([])

    ctx.stop()
  })

  it('打开先点亮遮罩，进入后再点亮内容；关闭先通知再熄内容，遮罩退场完毕才通知 closed', async () => {
    const ctx = mount(true)

    expect(ctx.events).toEqual(['open'])
    expect(ctx.overlayVisible.value).toBe(true)
    expect(ctx.contentVisible.value).toBe(false)

    await openAndEnter(ctx)
    expect(ctx.contentVisible.value).toBe(true)

    ctx.visible.value = false
    await nextTick()
    expect(ctx.events).toEqual(['open', 'close'])
    expect(ctx.contentVisible.value).toBe(false)
    expect(ctx.overlayVisible.value).toBe(true)

    ctx.onContentLeave()
    expect(ctx.overlayVisible.value).toBe(false)
    expect(ctx.events).toEqual(['open', 'close'])

    ctx.onOverlayLeave()
    expect(ctx.events).toEqual(['open', 'close', 'closed'])

    ctx.stop()
  })

  it('内容离场过程中重新打开：内容被点回来，旧内容迟到的离场不收走遮罩，也不发 closed', async () => {
    const ctx = mount(true)
    await openAndEnter(ctx)

    ctx.visible.value = false
    await nextTick()
    expect(ctx.contentVisible.value).toBe(false)

    // 内容还没离场完就重新打开：关闭链路在这里收住，打开副作用不重复执行
    ctx.visible.value = true
    await nextTick()
    expect(ctx.contentVisible.value).toBe(true)
    expect(ctx.overlayVisible.value).toBe(true)
    expect(ctx.events).toEqual(['open', 'close'])

    // 旧内容元素离场完毕后的 after-leave：不算数
    ctx.onContentLeave()
    expect(ctx.overlayVisible.value).toBe(true)
    expect(ctx.events).toEqual(['open', 'close'])

    // 之后的正常关闭仍然走完整条链路，closed 只发一次
    await closeFully(ctx)
    expect(ctx.overlayVisible.value).toBe(false)
    expect(ctx.events).toEqual(['open', 'close', 'close', 'closed'])

    ctx.stop()
  })

  it('遮罩离场过程中重新打开：重新点亮遮罩，旧遮罩迟到的离场不发 closed', async () => {
    const ctx = mount(true)
    await openAndEnter(ctx)

    ctx.visible.value = false
    await nextTick()
    ctx.onContentLeave()
    expect(ctx.overlayVisible.value).toBe(false)

    // 遮罩还没退场完就重新打开：不重复执行打开副作用
    ctx.visible.value = true
    await nextTick()
    expect(ctx.overlayVisible.value).toBe(true)
    expect(ctx.contentVisible.value).toBe(false)
    expect(ctx.events).toEqual(['open', 'close'])

    // 旧遮罩元素退场完毕后的 after-leave：不算数
    ctx.onOverlayLeave()
    expect(ctx.events).toEqual(['open', 'close'])

    await openAndEnter(ctx)
    expect(ctx.contentVisible.value).toBe(true)

    await closeFully(ctx)
    expect(ctx.events).toEqual(['open', 'close', 'close', 'closed'])

    ctx.stop()
  })

  it('遮罩进场中（内容尚未点亮）就关闭：直接收起遮罩，迟到的进场钩子不再点亮内容', async () => {
    const ctx = mount(true)
    expect(ctx.contentVisible.value).toBe(false)

    ctx.visible.value = false
    await nextTick()
    // 没有内容离场来收尾遮罩，遮罩必须由关闭动作自己收起，否则会一直留着
    expect(ctx.overlayVisible.value).toBe(false)
    expect(ctx.events).toEqual(['open', 'close'])

    ctx.onOverlayEnter()
    expect(ctx.contentVisible.value).toBe(false)

    ctx.onOverlayLeave()
    expect(ctx.events).toEqual(['open', 'close', 'closed'])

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
