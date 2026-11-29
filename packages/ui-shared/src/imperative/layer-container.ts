import { render } from 'vue'

export interface LayerContainerOptions {
  tag: 'ul' | 'div'
  className: string
  mount(container: HTMLElement): void
  detach(container: HTMLElement): void
  /** 返回 false 时丢弃失联容器并重建。缺省一直复用。 */
  reusable?: (container: HTMLElement) => boolean
}

/** 命令式弹层的单个宿主容器：创建、复用、卸载。 */
export function createLayerContainer(options: LayerContainerOptions) {
  let container: HTMLElement | null = null

  const ensure = () => {
    if (container && (options.reusable?.(container) ?? true)) return container

    container = document.createElement(options.tag)
    container.className = options.className
    options.mount(container)
    return container
  }

  const destroy = () => {
    if (!container) return
    render(null, container)
    options.detach(container)
    container = null
  }

  return { ensure, destroy }
}
