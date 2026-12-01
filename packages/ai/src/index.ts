// 第三方纯 CSS 子路径的 ambient 声明由 pack.copy 拷成 dist/css-shims.d.ts；
// 只有 `import` 形态会被写进 emit 出的 dist/index.d.ts（`import type` 会被丢弃）
import './css-shims.js'

export * from './chat'
export * from './components'
export type * from './providers'
// 仅导出 AskQuestionOption / Item / Answer / Result 与 createQuestionToolMeta；createBuiltinTools 等内置工具工厂不对外公开
export { createQuestionToolMeta } from './tools'
export type {
  AskQuestionOption,
  AskQuestionItem,
  AskQuestionAnswer,
  AskQuestionResult,
  CreateQuestionToolMetaOptions
} from './tools'
export type * from './types'
