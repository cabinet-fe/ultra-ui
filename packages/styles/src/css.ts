/**
 * `@veltra/styles/*.css` 的类型占位。
 *
 * 这些子路径的真实目标是纯 CSS（`dist/*.css`），本仓各组件 `style.ts` 会以副作用形式
 * import 它们，声明产物（`.d.ts`）也原样保留了这些说明符。宿主若开启
 * `noUncheckedSideEffectImports`（TS 6 默认开启）且未引入 `vite/client`，
 * 解析 `.css` 说明符就会报 TS2882；`skipLibCheck: false` 时更会沿用到本包 d.ts 里。
 * 所以 exports 的 `types` 条件统一指向本文件，让 `.css` 子路径始终有可解析的声明。
 *
 * 本文件不参与运行时代码，仅为类型解析服务。
 */
export {}
