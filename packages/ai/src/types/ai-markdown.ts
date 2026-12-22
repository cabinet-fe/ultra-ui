import type {
  EngineOptions,
  MarkdownNode,
  ParseOptions,
  ParserExtension,
  RenderContext,
  RenderOptions
} from 'smooth-mark'
import type { Component, VNodeChild } from 'vue'

/** smooth-mark 全部 AST 节点类型联合 */
export type AiMarkdownNodeType = MarkdownNode['type']

/** 宿主显式声明已消毒的安全 HTML 片段（用于 highlightCode / renderMath，避免误将普通字符串走 innerHTML） */
export interface AiMarkdownTrustedHtml {
  html: string
}

/** 自定义节点渲染函数：第 3 参数 defaultRender 允许精准拦截单类场景后回落默认渲染 */
export type AiMarkdownNodeRenderer<K extends AiMarkdownNodeType = AiMarkdownNodeType> = (
  node: Extract<MarkdownNode, { type: K }>,
  context: RenderContext<VNodeChild>,
  defaultRender: () => VNodeChild
) => VNodeChild

/** 按节点类型映射的自定义渲染表（显式置为 undefined 将交由 fallback 兜底） */
export type AiMarkdownRendererMap = Partial<{
  [K in AiMarkdownNodeType]: AiMarkdownNodeRenderer<K> | undefined
}>

/** Callout 提示容器语义配置 */
export interface AiMarkdownCalloutConfig {
  title?: string
  tone?: 'info' | 'success' | 'warning' | 'danger'
  icon?: Component
}

/**
 * smooth-mark Markdown 渲染配置，由 `UAiChat` / `UAiMessageList` / `UAiBubble` 的 `rendererProps` 透传。
 */
export interface AiMarkdownOptions {
  /**
   * 全量覆盖启用的语法扩展列表。
   * 缺省启用 `gfm()`、`math()` 与常用提示容器（note / info / tip / warning / caution / danger / error），
   * 默认不启用 raw `html()`。
   */
  extensions?: readonly ParserExtension[]
  /** 在 `DEFAULT_EXTENSIONS` 基础上增量追加的语法扩展（仅未指定 `extensions` 时生效） */
  extraExtensions?: readonly ParserExtension[]
  /** 流式阶段未闭合行内语法策略；默认 `'optimistic'` 防闪烁 */
  inlineUnclosed?: EngineOptions['inlineUnclosed']
  /** 内置高频命名实体未命中时的外部解码钩子 */
  decodeEntity?: ParseOptions['decodeEntity']
  /** 覆盖任意 AST 节点的 Vue VNode 渲染函数；第 3 参数 `defaultRender` 可按需回落默认渲染 */
  renderer?: AiMarkdownRendererMap
  /** 未命中渲染函数时的兜底渲染函数 */
  fallback?: RenderOptions<VNodeChild>['fallback']
  /** 是否在新标签页打开外链（附 `rel="noopener noreferrer"`），默认 `true` */
  openLinksInNewTab?: boolean
  /**
   * 代码块语法高亮钩子：
   * - 返回 `VNodeChild` / `string` 安全渲染（绝不走 innerHTML）；
   * - 返回 `{ html: string }` 表示宿主已自行消毒并走 `innerHTML`；
   * - 返回 `null` / `undefined` 回落默认纯文本代码块。
   */
  highlightCode?: (
    code: string,
    lang: string,
    meta: string
  ) => VNodeChild | AiMarkdownTrustedHtml | null | undefined
  /**
   * LaTeX 数学公式渲染钩子：
   * - 返回 `VNodeChild` 安全渲染；
   * - 返回 `{ html: string }` 表示宿主已自行消毒并走 `innerHTML`；
   * - 返回 `null` / `undefined` 回落默认 LaTeX 源码展示。
   */
  renderMath?: (
    latex: string,
    display: boolean
  ) => VNodeChild | AiMarkdownTrustedHtml | null | undefined
  /** URL 转换钩子：在内置协议校验后执行，返回 `null` 则拦截并降级为纯文本 */
  transformUrl?: (url: string, kind: 'link' | 'image') => string | null
  /** 自定义或覆盖 Callout 容器的标题、色调与图标（键为容器名） */
  callouts?: Record<string, AiMarkdownCalloutConfig>
  /** 复制成功时是否额外弹出 toast 提示（默认 `false`，按钮自带 Check 动效；复制失败始终提示） */
  copyToast?: boolean
}
