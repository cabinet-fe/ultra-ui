// @vitest-environment happy-dom

import { describe, expect, it } from 'vite-plus/test'
import { createApp, h, nextTick, ref } from 'vue'

import Avatar from '../avatar.vue'

function mount(props: Record<string, unknown>, slot?: string) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({
    render: () => h(Avatar, props, slot === undefined ? undefined : () => slot)
  })
  app.mount(host)

  return {
    host,
    root: host.firstElementChild as HTMLElement,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

describe('共享头像', () => {
  it('按传入前缀生成块、尺寸和 round 类，无图时展示插槽', () => {
    const { root, unmount } = mount({ prefix: 'um-', size: 'small', shape: 'round' }, '吴')

    expect(root.classList.contains('um-avatar')).toBe(true)
    expect(root.classList.contains('um-avatar--small')).toBe(true)
    expect(root.classList.contains('is-round')).toBe(true)
    expect(root.querySelector('img')).toBeNull()
    expect(root.textContent).toContain('吴')

    unmount()
  })

  it('有 src 时渲染图片，加载失败后回退插槽并派发 error', async () => {
    const errors: Event[] = []
    const { host, unmount } = mount(
      { prefix: 'u-', src: '/a.png', alt: '头像', onError: (ev: Event) => errors.push(ev) },
      '回退'
    )

    const img = host.querySelector('img')
    expect(img?.getAttribute('src')).toBe('/a.png')
    expect(img?.getAttribute('alt')).toBe('头像')
    expect(img?.classList.contains('u-avatar__image')).toBe(true)

    img!.dispatchEvent(new Event('error'))
    await nextTick()

    expect(errors).toHaveLength(1)
    expect(host.querySelector('img')).toBeNull()
    expect(host.querySelector('.u-avatar__fallback')?.textContent).toContain('回退')

    unmount()
  })

  it('更换 src 后清除错误态并重新渲染图片', async () => {
    const src = ref('/a.png')
    const host = document.createElement('div')
    document.body.appendChild(host)
    const app = createApp({
      render: () => h(Avatar, { prefix: 'u-', src: src.value }, () => '回退')
    })
    app.mount(host)

    host.querySelector('img')!.dispatchEvent(new Event('error'))
    await nextTick()
    expect(host.querySelector('img')).toBeNull()

    src.value = '/b.png'
    await nextTick()

    const img = host.querySelector('img')
    expect(img?.getAttribute('src')).toBe('/b.png')
    expect(host.querySelector('.u-avatar__fallback')).toBeNull()

    app.unmount()
    host.remove()
  })
})
