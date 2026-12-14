// @vitest-environment happy-dom

import { describe, expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick } from 'vue'

import UFileViewer from '../file-viewer.vue'
import { bindPanScroll } from '../helper'

interface MountOptions {
  props?: Record<string, unknown>
  slots?: Record<string, unknown>
}

function mountViewer(files: { name: string; src: string }[], { props, slots }: MountOptions = {}) {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createApp({ render: () => h(UFileViewer, { files, ...props }, slots) })
  app.mount(host)
  return {
    host,
    unmount() {
      app.unmount()
      host.remove()
    }
  }
}

function imageRotation(host: HTMLElement): number {
  const transform = host.querySelector<HTMLImageElement>('.u-file-viewer__image img')!.style
    .transform
  const m = transform.match(/rotate\((-?[\d.]+)deg\)/)
  if (!m) throw new Error(`无法解析 img transform: ${transform}`)
  return Number(m[1])
}

const PNG_A = { name: 'a.png', src: 'https://example.com/a.png' }
const PNG_B = { name: 'b.png', src: 'https://example.com/b.png' }

describe('UFileViewer 图片预览回归（内嵌 UImagePreviewer）', () => {
  it('传入图片项时渲染内嵌预览面与 img，无 lightbox 遮罩', async () => {
    const { host, unmount } = mountViewer([{ name: 'a.png', src: 'https://example.com/a.png' }])
    // previewer 为异步组件，等待 loader 解析并挂载
    await vi.waitFor(() => {
      expect(host.querySelector('.u-file-viewer__image')).toBeTruthy()
    })

    // 宿主覆盖类与组件自带预览面类落在同一元素上（file-viewer 模态覆盖依赖此前提）
    const stage = host.querySelector<HTMLElement>('.u-file-viewer__image')
    expect(stage).toBeTruthy()
    expect(stage!.classList.contains('u-image-previewer__stage')).toBe(true)
    expect(stage!.querySelector('img')!.getAttribute('src')).toBe('https://example.com/a.png')
    expect(host.querySelector('.u-image-previewer.is-modal')).toBeNull()
    // 控制台由宿主渲染在画布内（共享 PreviewDock），不是内嵌预览面自带的 lightbox 工具栏
    expect(host.querySelector('.u-file-viewer__body > .u-image-previewer__toolbar')).toBeTruthy()
    unmount()
  })

  it('工具栏缩放按钮经 expose 驱动预览面并回显百分比', async () => {
    const { host, unmount } = mountViewer([{ name: 'a.png', src: 'https://example.com/a.png' }])
    await vi.waitFor(() => {
      expect(host.querySelector('.u-file-viewer__image')).toBeTruthy()
    })

    host.querySelector<HTMLElement>('[aria-label="放大"]')!.click()
    await nextTick()

    const transform = host.querySelector<HTMLElement>('.u-file-viewer__image')!.style.transform
    expect(transform).toContain('scale(1.1)')
    expect(host.querySelector('.u-image-previewer__zoom-value')!.textContent).toBe('110%')

    host.querySelector<HTMLElement>('[aria-label="重置视图"]')!.click()
    await nextTick()
    expect(host.querySelector<HTMLElement>('.u-file-viewer__image')!.style.transform).toContain(
      'scale(1)'
    )
    unmount()
  })
})

describe('UFileViewer 侧栏折叠', () => {
  it('多文件默认展开，按钮与 [ 键切换折叠', async () => {
    const { host, unmount } = mountViewer([PNG_A, PNG_B])
    const sidebar = host.querySelector<HTMLElement>('.u-file-viewer__sidebar')
    expect(sidebar).toBeTruthy()
    expect(sidebar!.classList.contains('is-collapsed')).toBe(false)

    host.querySelector<HTMLElement>('[aria-label="切换文件列表"]')!.click()
    await nextTick()
    expect(sidebar!.classList.contains('is-collapsed')).toBe(true)

    host
      .querySelector<HTMLElement>('.u-file-viewer')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: '[', bubbles: true }))
    await nextTick()
    expect(sidebar!.classList.contains('is-collapsed')).toBe(false)
    unmount()
  })

  it('单文件不渲染侧栏与折叠按钮', () => {
    const { host, unmount } = mountViewer([PNG_A])
    expect(host.querySelector('.u-file-viewer__sidebar')).toBeNull()
    expect(host.querySelector('[aria-label="切换文件列表"]')).toBeNull()
    unmount()
  })
})

describe('UFileViewer 内嵌全屏扩展', () => {
  it('一键全屏切换 is-modal，Esc 退出并解锁 body 滚动', async () => {
    const { host, unmount } = mountViewer([PNG_A])
    const root = host.querySelector<HTMLElement>('.u-file-viewer')!
    expect(root.classList.contains('is-modal')).toBe(false)

    host.querySelector<HTMLElement>('[aria-label="全屏查看"]')!.click()
    await nextTick()
    expect(root.classList.contains('is-modal')).toBe(true)
    expect(document.body.style.overflow).toBe('hidden')
    expect(root.querySelector('[aria-label="关闭预览"]')).toBeTruthy()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(root.classList.contains('is-modal')).toBe(false)
    expect(document.body.style.overflow).toBe('')
    unmount()
  })
})

describe('UFileViewer 键盘交互', () => {
  it('方向键切文件，+ 放大且 0 重置视图', async () => {
    const { host, unmount } = mountViewer([PNG_A, PNG_B])
    await vi.waitFor(() => {
      expect(host.querySelector('.u-file-viewer__image')).toBeTruthy()
    })
    const root = host.querySelector<HTMLElement>('.u-file-viewer')!

    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await vi.waitFor(() => {
      expect(host.querySelector('.u-file-viewer__name')!.textContent).toBe('b.png')
      expect(host.querySelector('.u-file-viewer__image')).toBeTruthy()
    })

    root.dispatchEvent(new KeyboardEvent('keydown', { key: '+', bubbles: true }))
    await nextTick()
    expect(host.querySelector('.u-image-previewer__zoom-value')!.textContent).toBe('110%')

    root.dispatchEvent(new KeyboardEvent('keydown', { key: '0', bubbles: true }))
    await nextTick()
    expect(host.querySelector('.u-image-previewer__zoom-value')!.textContent).toBe('100%')
    unmount()
  })
})

describe('UFileViewer 顶栏操作插槽', () => {
  it('#actions 插槽渲染业务方下载按钮并透传当前文件', () => {
    const { host, unmount } = mountViewer([PNG_A], {
      slots: {
        actions: ({ file }: { file?: { name: string } }) =>
          h('button', { class: 'custom-action', 'data-name': file?.name }, '下载')
      }
    })

    const action = host.querySelector<HTMLElement>('.custom-action')!
    expect(action).toBeTruthy()
    expect(action.dataset.name).toBe('a.png')
    // 内置下载按钮已移除
    expect(host.querySelector('[aria-label="下载"]')).toBeNull()
    unmount()
  })
})

describe('UFileViewer 图片旋转', () => {
  it('共享控制台旋转按钮与 r / R 快捷键，复位一并归零', async () => {
    const { host, unmount } = mountViewer([PNG_A])
    await vi.waitFor(() => {
      expect(host.querySelector('.u-file-viewer__image img')).toBeTruthy()
    })
    const root = host.querySelector<HTMLElement>('.u-file-viewer')!

    host.querySelector<HTMLElement>('[aria-label="向右旋转"]')!.click()
    await nextTick()
    expect(imageRotation(host)).toBe(90)

    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }))
    await nextTick()
    expect(imageRotation(host)).toBe(180)

    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'R', bubbles: true }))
    await nextTick()
    expect(imageRotation(host)).toBe(90)

    host.querySelector<HTMLElement>('.u-image-previewer__zoom-value')!.click()
    await nextTick()
    expect(imageRotation(host)).toBe(0)
    unmount()
  })

  it('rotatable 为 false 时隐藏旋转按钮且 r 快捷键失效', async () => {
    const { host, unmount } = mountViewer([PNG_A], { props: { rotatable: false } })
    await vi.waitFor(() => {
      expect(host.querySelector('.u-file-viewer__image img')).toBeTruthy()
    })

    expect(host.querySelector('[aria-label="向右旋转"]')).toBeNull()
    host
      .querySelector<HTMLElement>('.u-file-viewer')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }))
    await nextTick()
    expect(imageRotation(host)).toBe(0)
    unmount()
  })

  it('切文件时旋转角度重置', async () => {
    const { host, unmount } = mountViewer([PNG_A, PNG_B])
    await vi.waitFor(() => {
      expect(host.querySelector('.u-file-viewer__image img')).toBeTruthy()
    })

    host.querySelector<HTMLElement>('[aria-label="向右旋转"]')!.click()
    await nextTick()
    expect(imageRotation(host)).toBe(90)

    host
      .querySelector<HTMLElement>('.u-file-viewer')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await vi.waitFor(() => {
      expect(host.querySelector('.u-file-viewer__name')!.textContent).toBe('b.png')
      expect(host.querySelector('.u-file-viewer__image img')).toBeTruthy()
    })
    expect(imageRotation(host)).toBe(0)
    unmount()
  })
})

describe('bindPanScroll', () => {
  it('按指针位移平移滚动位置并在解绑后清理状态', () => {
    const el = document.createElement('div')
    el.scrollLeft = 100
    el.scrollTop = 50
    const fire = (type: string, x = 0, y = 0) =>
      el.dispatchEvent(
        new PointerEvent(type, { pointerId: 1, isPrimary: true, button: 0, clientX: x, clientY: y })
      )
    const unbind = bindPanScroll(el)

    fire('pointerdown', 10, 10)
    expect(el.classList.contains('is-panning')).toBe(true)
    fire('pointermove', 30, 25)
    expect(el.scrollLeft).toBe(80)
    expect(el.scrollTop).toBe(35)
    fire('pointerup')
    expect(el.classList.contains('is-panning')).toBe(false)
    unbind()
  })
})
