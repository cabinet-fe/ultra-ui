/**
 * pdfjs JBIG2 / CCITT Fax 解码器（jbig2.wasm，WasmImage 按需加载）。
 *
 * 源码态（veltra-dev / playground / Vite 开发态）：由 Vite 的 `?url` 解析出地址后 fetch 二进制；
 * 打包态：vite.config.ts 的 inlinePdfjsWasm 插件把本模块整体替换为内联 base64 的纯 JS chunk，
 * 产物不再依赖外部 `.wasm` 文件（不受服务器 MIME、CSP connect-src 与下游 bundler 差异影响）。
 */
import wasmUrl from 'pdfjs-dist/wasm/jbig2.wasm?url'

/** 加载结果缓存：web worker 内同一解码器会被多页复用，避免重复下载与解码 */
let cache: Promise<Uint8Array> | null = null

/** 按需加载 jbig2.wasm；失败时清空缓存以便重试，每次返回副本避免外部 transfer 污染缓存 */
export async function loadWasm(): Promise<Uint8Array> {
  try {
    cache ??= fetch(wasmUrl).then(async (response) => {
      if (!response.ok) {
        throw new Error(`Failed to fetch ${wasmUrl}: ${response.status} ${response.statusText}`)
      }
      return new Uint8Array(await response.arrayBuffer())
    })
    return (await cache).slice()
  } catch (err) {
    cache = null
    throw err
  }
}
