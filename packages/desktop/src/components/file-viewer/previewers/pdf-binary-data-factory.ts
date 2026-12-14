/**
 * pdfjs worker 侧二进制资源（WASM / CMap / 标准字体）的取数工厂与资源目录解析。
 *
 * pdfjs-dist 6.5 起 JBIG2 / CCITT Fax 与 JPEG2000 解码统一走 WasmImage：worker 通过
 * `FetchBinaryData` 消息向主线程的 BinaryDataFactory 索取 `.wasm`。未配置 `wasmUrl` 时
 * 内置工厂按需懒加载随包分发的解码器；配置 `pdfResourceUrl` 时仍走原生 DOMBinaryDataFactory。
 */

/** 与 pdfjs 内部 `FetchBinaryData` 消息一致的请求参数 */
export interface BinaryDataRequest {
  /** pdfjs 资源类型：`cMapUrl` / `standardFontDataUrl` / `wasmUrl` */
  kind: string
  /** 资源文件名，如 `jbig2.wasm` */
  filename: string
}

/** 内置 WASM 解码器：随包分发，未配置 `pdfResourceUrl` 时默认可用 */
const BUILTIN_WASM_LOADERS: Record<string, () => Promise<Uint8Array>> = {
  'jbig2.wasm': () => import('./pdf-wasm-jbig2').then((m) => m.loadWasm()),
  'openjpeg.wasm': () => import('./pdf-wasm-openjpeg').then((m) => m.loadWasm())
}

/**
 * 默认 BinaryDataFactory：只提供内置的 JBIG2 与 JPEG2000 WASM，
 * 其余资源（CMap / 标准字体）仍要求使用方配置 `pdfResourceUrl`。
 */
export class BuiltinPdfBinaryDataFactory {
  async fetch({ kind, filename }: BinaryDataRequest): Promise<Uint8Array> {
    const loader = kind === 'wasmUrl' ? BUILTIN_WASM_LOADERS[filename] : undefined
    if (loader) return loader()
    // 与 pdfjs BaseBinaryDataFactory 报错语义保持一致，便于使用方按提示补配置
    throw new Error(`Ensure that the \`${kind}\` API parameter is provided.`)
  }
}

/**
 * 解析 pdfjs 资源目录：相对路径按 `baseUri`（默认 `document.baseURI`）归一为绝对 URL。
 *
 * worker 内 `useWorkerFetch` 拉取相对路径时以 worker 脚本地址为基准，直接拼接会落到
 * `/assets/cmaps/...` 之类的错误位置；绝对 URL 可避免这种错位。解析失败或无 baseUri 时
 * 回退为字符串拼接（保持原有行为）。
 */
export function resolvePdfResourceDir(root: string, dir: string, baseUri?: string): string {
  const normalizedRoot = root.endsWith('/') ? root : `${root}/`
  const base = baseUri ?? (typeof document === 'undefined' ? undefined : document.baseURI)
  if (base) {
    try {
      return new URL(dir, new URL(normalizedRoot, base)).href
    } catch {
      // baseUri / root 无法用于 URL 解析，走下方拼接回退
    }
  }
  return `${normalizedRoot}${dir}`
}
