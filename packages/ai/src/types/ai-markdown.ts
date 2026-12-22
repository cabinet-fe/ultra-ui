import type {
  EngineOptions,
  ParseOptions,
  ParserExtension,
  RenderOptions,
  Renderer
} from 'smooth-mark'
import type { VNodeChild } from 'vue'

/**
 * smooth-mark Markdown 渲染配置，由 `UAiChat` / `UAiMessageList` / `UAiBubble` 的 `rendererProps` 透传。
 */
export interface AiMarkdownOptions {
  /**
   * 启用的语法扩展列表。
   * 缺省启用 `gfm()`、`math()` 与常用提示容器（note / info / tip / warning / caution / danger / error），
   * 默认不启用 raw `html()`。传入后将完全覆盖默认扩展集合。
   */
  extensions?: readonly ParserExtension[]
  /** 流式阶段未闭合行内语法策略；默认 `'optimistic'` 防闪烁，终态走全量解析 */
  inlineUnclosed?: EngineOptions['inlineUnclosed']
  /** 内置高频命名实体未命中时的外部解码钩子 */
  decodeEntity?: ParseOptions['decodeEntity']
  /** 覆盖任意 AST 节点的 Vue VNode 渲染函数（与默认渲染表合并，传入项优先） */
  renderer?: Partial<Renderer<VNodeChild>>
  /** 未命中渲染函数时的兜底渲染函数 */
  fallback?: RenderOptions<VNodeChild>['fallback']
  /** 是否在新标签页打开外链（附 `rel="noopener noreferrer"`），默认 `true` */
  openLinksInNewTab?: boolean
}
