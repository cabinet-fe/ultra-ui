import {
  $insertNodes,
  DecoratorNode,
  $getNodeByKey,
  type DOMConversionMap,
  type DOMConversionOutput,
  type DOMExportOutput,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type SerializedLexicalNode,
  type Spread
} from 'lexical'

let imageUid = 0

function nextImageId(): string {
  return `rte-img-${++imageUid}`
}

export interface SerializedImageNode extends Spread<
  { src: string; alt: string; id: string; width: number; height: number },
  SerializedLexicalNode
> {}

export interface ImageNodeOptions {
  src: string
  alt?: string
  id?: string
  /** 上传中：显示本地预览并盖一层加载指示，不参与序列化 */
  uploading?: boolean
  /** 显示尺寸（px），0 表示自然尺寸（受 max-width 约束） */
  width?: number
  height?: number
}

/**
 * 图片节点：src 为最终可用的图片地址（http 链接、相对路径、data URL），
 * 插入时先以本地 objectURL 预览并标记 uploading，上传函数返回地址后由
 * completeImageUpload 换成正式地址。uploading 不参与序列化，仅会话内有效。
 * 本仓库为手写 Vue 绑定（无 React 适配层），不走 decorate 渲染管道，
 * createDOM 返回 wrapper：`<span><img><加载指示><缩放柄></span>`，选中与拖拽
 * 缩放由组件层（use-image-resize）基于 data-rte-image-key 驱动。
 */
export class ImageNode extends DecoratorNode<void> {
  __src: string
  __alt: string
  __id: string
  __uploading: boolean
  __width: number
  __height: number

  static override getType(): string {
    return 'u-image'
  }

  static override clone(node: ImageNode): ImageNode {
    return new ImageNode(
      node.__src,
      node.__alt,
      node.__id,
      node.__uploading,
      node.__width,
      node.__height,
      node.__key
    )
  }

  static override importJSON(serializedNode: SerializedImageNode): ImageNode {
    return $createImageNode({
      src: serializedNode.src,
      alt: serializedNode.alt,
      id: serializedNode.id,
      width: serializedNode.width,
      height: serializedNode.height
    })
  }

  constructor(
    src: string,
    alt = '',
    id = nextImageId(),
    uploading = false,
    width = 0,
    height = 0,
    key?: NodeKey
  ) {
    super(key)
    this.__src = src
    this.__alt = alt
    this.__id = id
    this.__uploading = uploading
    this.__width = width
    this.__height = height
  }

  static override importDOM(): DOMConversionMap | null {
    return { img: () => ({ conversion: convertImageElement, priority: 0 }) }
  }

  override exportDOM(): DOMExportOutput {
    const element = document.createElement('img')
    element.setAttribute('src', this.__src)
    element.setAttribute('class', 'u-rte-image')
    element.setAttribute('alt', this.__alt)
    element.setAttribute('data-rte-image-id', this.__id)
    if (this.__width) element.setAttribute('width', String(this.__width))
    if (this.__height) element.setAttribute('height', String(this.__height))
    return { element }
  }

  override exportJSON(): SerializedImageNode {
    return {
      type: 'u-image',
      version: 1,
      src: this.__src,
      alt: this.__alt,
      id: this.__id,
      width: this.__width,
      height: this.__height
    }
  }

  override createDOM(): HTMLElement {
    const wrapper = document.createElement('span')
    wrapper.className = 'u-rte-image-wrap'
    wrapper.contentEditable = 'false'
    wrapper.setAttribute('data-rte-image-key', this.__key)

    const img = document.createElement('img')
    img.className = 'u-rte-image'
    img.src = this.__src
    img.alt = this.__alt
    img.draggable = false
    if (this.__width) img.style.width = `${this.__width}px`
    if (this.__height) img.style.height = `${this.__height}px`

    const handle = document.createElement('span')
    handle.className = 'u-rte-image-resizer'
    handle.setAttribute('aria-hidden', 'true')

    wrapper.append(img, handle)
    syncUploadingState(wrapper, this.__uploading)
    return wrapper
  }

  override updateDOM(prevNode: ImageNode, element: HTMLElement): boolean {
    const img = element.querySelector('img')
    if (!img) return false
    if (prevNode.__src !== this.__src) img.src = this.__src
    if (prevNode.__alt !== this.__alt) img.alt = this.__alt
    if (prevNode.__width !== this.__width) {
      if (this.__width) img.style.width = `${this.__width}px`
      else img.style.removeProperty('width')
    }
    if (prevNode.__height !== this.__height) {
      if (this.__height) img.style.height = `${this.__height}px`
      else img.style.removeProperty('height')
    }
    if (prevNode.__uploading !== this.__uploading) {
      syncUploadingState(element, this.__uploading)
    }
    return false
  }

  /** Vue 环境无 React 渲染管道，装饰内容即 createDOM 返回的元素本身 */
  override decorate(): null {
    return null
  }

  getSrc(): string {
    return this.__src
  }

  isUploading(): boolean {
    return this.__uploading
  }

  /** 写入最终地址并结束上传中状态 */
  setSrc(src: string): void {
    const self = this.getWritable()
    self.__src = src
    self.__uploading = false
  }

  /** 写入显示尺寸（拖拽缩放结束时调用），px，0 表示恢复自然尺寸 */
  setWidthAndHeight(width: number, height: number): void {
    const self = this.getWritable()
    self.__width = width
    self.__height = height
  }
}

function syncUploadingState(wrapper: HTMLElement, uploading: boolean): void {
  wrapper.classList.toggle('is-uploading', uploading)
  const spinner = wrapper.querySelector('.u-rte-image-spinner')
  if (uploading && !spinner) {
    const indicator = document.createElement('span')
    indicator.className = 'u-rte-image-spinner'
    indicator.setAttribute('aria-hidden', 'true')
    wrapper.querySelector('.u-rte-image-resizer')?.before(indicator)
  } else if (!uploading) {
    spinner?.remove()
  }
}

function convertImageElement(domNode: HTMLElement): DOMConversionOutput {
  const src = domNode.getAttribute('src')
  if (!src) return { node: null }
  return {
    node: $createImageNode({
      src,
      alt: domNode.getAttribute('alt') ?? '',
      id: domNode.getAttribute('data-rte-image-id') ?? undefined,
      width: parseInt(domNode.getAttribute('width') ?? '') || 0,
      height: parseInt(domNode.getAttribute('height') ?? '') || 0
    })
  }
}

export function $createImageNode(options: ImageNodeOptions): ImageNode {
  return new ImageNode(
    options.src,
    options.alt ?? '',
    options.id ?? nextImageId(),
    options.uploading ?? false,
    options.width ?? 0,
    options.height ?? 0
  )
}

export function $isImageNode(node: LexicalNode | null | undefined): node is ImageNode {
  return node instanceof ImageNode
}

// 各编辑器实例创建的图片 objectURL，用于节点删除 / 组件卸载时回收
const objectUrls = new WeakMap<LexicalEditor, Set<string>>()

function getImageObjectUrls(editor: LexicalEditor): Set<string> {
  let urls = objectUrls.get(editor)
  if (!urls) {
    urls = new Set()
    objectUrls.set(editor, urls)
  }
  return urls
}

/** 待上传图片：先插入 objectURL 预览，上传完成后按 key 换地址 */
export interface InsertedImage {
  key: string
  file: File
}

export function insertImageFiles(editor: LexicalEditor, files: File[]): InsertedImage[] {
  const urls = getImageObjectUrls(editor)
  const inserted: InsertedImage[] = []

  editor.update(() => {
    const nodes = files.map((file) => {
      const src = URL.createObjectURL(file)
      urls.add(src)
      return $createImageNode({ src, alt: file.name, uploading: true })
    })
    $insertNodes(nodes)
    nodes.forEach((node, index) => inserted.push({ key: node.getKey(), file: files[index]! }))
  })

  return inserted
}

/** 上传成功：把预览换成正式地址，objectURL 随后由 gcImageObjectUrls 回收 */
export function completeImageUpload(editor: LexicalEditor, key: string, src: string): void {
  editor.update(() => {
    const node = $getNodeByKey(key)
    if ($isImageNode(node)) node.setSrc(src)
  })
}

/** 上传失败：移除占位图片 */
export function failImageUpload(editor: LexicalEditor, key: string): void {
  editor.update(() => {
    const node = $getNodeByKey(key)
    node?.remove()
  })
}

/** 回收已从内容中移除的图片 objectURL，aliveUrls 为当前内容中仍存活的图片地址 */
export function gcImageObjectUrls(editor: LexicalEditor, aliveUrls: Set<string>): void {
  const urls = objectUrls.get(editor)
  if (!urls?.size) return
  urls.forEach((url) => {
    if (!aliveUrls.has(url)) {
      URL.revokeObjectURL(url)
      urls.delete(url)
    }
  })
}

/** 回收该编辑器创建的全部图片 objectURL（组件卸载时调用） */
export function revokeImageObjectUrls(editor: LexicalEditor): void {
  const urls = objectUrls.get(editor)
  urls?.forEach((url) => URL.revokeObjectURL(url))
  objectUrls.delete(editor)
}
