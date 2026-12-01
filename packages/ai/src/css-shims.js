/**
 * 空模块落点：`dist/index.d.ts` 与 `dist/components/ai-bubble/style.d.ts` 顶部的
 * `import './css-shims.js'` 需要一个可解析的运行时目标（否则 tsc / Node 会报找不到模块）。
 * 这里显式导出 `undefined`，让文件既非空、又不在运行时引入任何副作用。
 */
export const CSS_SHIMS = undefined
