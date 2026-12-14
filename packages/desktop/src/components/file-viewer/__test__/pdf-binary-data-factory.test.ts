import { describe, expect, it, vi } from 'vite-plus/test'

import {
  BuiltinPdfBinaryDataFactory,
  resolvePdfResourceDir
} from '../previewers/pdf-binary-data-factory'

const JBIG2_BYTES = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00])
const OPENJPEG_BYTES = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0x02])

const BASE_URI = 'https://example.com/apps/viewer/index.html'

describe('BuiltinPdfBinaryDataFactory', () => {
  it('按需加载内置 jbig2 / openjpeg wasm，并返回互不共享的副本', async () => {
    const requested: string[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        const url = String(input)
        requested.push(url)
        // 源码态模块经 `?url` 取得地址后 fetch，按文件名区分两份二进制
        return new Response(url.includes('jbig2') ? JBIG2_BYTES : OPENJPEG_BYTES)
      })
    )

    try {
      const factory = new BuiltinPdfBinaryDataFactory()
      const jbig2First = await factory.fetch({ kind: 'wasmUrl', filename: 'jbig2.wasm' })
      const jbig2Second = await factory.fetch({ kind: 'wasmUrl', filename: 'jbig2.wasm' })
      const openjpeg = await factory.fetch({ kind: 'wasmUrl', filename: 'openjpeg.wasm' })

      expect([...jbig2First]).toEqual([...JBIG2_BYTES])
      expect([...openjpeg]).toEqual([...OPENJPEG_BYTES])

      // 缓存命中：同一文件只下载一次
      expect(requested.filter((url) => url.includes('jbig2.wasm'))).toHaveLength(1)
      expect(requested.some((url) => url.includes('openjpeg.wasm'))).toBe(true)

      // 每次返回独立缓冲区，外部 transfer 不会污染模块内缓存
      expect(jbig2First).not.toBe(jbig2Second)
      expect(jbig2First.buffer).not.toBe(jbig2Second.buffer)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('未内置的 wasm 文件与非 wasmUrl 资源抛出包含 kind 的配置错误', async () => {
    const factory = new BuiltinPdfBinaryDataFactory()

    await expect(factory.fetch({ kind: 'wasmUrl', filename: 'qcms_bg.wasm' })).rejects.toThrow(
      '`wasmUrl` API parameter is provided'
    )
    await expect(
      factory.fetch({ kind: 'cMapUrl', filename: 'UniGB-UCS2-H.bcmap' })
    ).rejects.toThrow('`cMapUrl` API parameter is provided')
    await expect(
      factory.fetch({ kind: 'standardFontDataUrl', filename: 'LiberationSans-Regular.ttf' })
    ).rejects.toThrow('`standardFontDataUrl` API parameter is provided')
  })
})

describe('resolvePdfResourceDir', () => {
  it('相对路径按 baseUri 归一为绝对 URL', () => {
    expect(resolvePdfResourceDir('./pdfjs-resources', 'cmaps/', BASE_URI)).toBe(
      'https://example.com/apps/viewer/pdfjs-resources/cmaps/'
    )
    expect(resolvePdfResourceDir('./pdfjs-resources/', 'wasm/', BASE_URI)).toBe(
      'https://example.com/apps/viewer/pdfjs-resources/wasm/'
    )
    expect(resolvePdfResourceDir('/pdfjs-resources/', 'standard_fonts/', BASE_URI)).toBe(
      'https://example.com/pdfjs-resources/standard_fonts/'
    )
  })

  it('绝对 HTTP URL 作为根目录', () => {
    expect(resolvePdfResourceDir('https://cdn.example.com/pdfjs', 'cmaps/', BASE_URI)).toBe(
      'https://cdn.example.com/pdfjs/cmaps/'
    )
  })

  it('无 baseUri 时回退字符串拼接', () => {
    expect(resolvePdfResourceDir('./pdfjs-resources', 'cmaps/')).toBe('./pdfjs-resources/cmaps/')
    expect(resolvePdfResourceDir('./pdfjs-resources/', 'wasm/')).toBe('./pdfjs-resources/wasm/')
  })

  it('baseUri 无法解析相对路径时回退字符串拼接', () => {
    expect(resolvePdfResourceDir('./pdfjs-resources', 'cmaps/', 'about:blank')).toBe(
      './pdfjs-resources/cmaps/'
    )
  })
})
