import { cpSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import { NodePackageImporter } from 'sass-embedded'
import unpluginVueJsx from 'unplugin-vue-jsx/rolldown'
import unpluginVue from 'unplugin-vue/rolldown'
import type { Plugin } from 'vite-plus'
import { defineConfig } from 'vite-plus'

import { registerSfcTsResolver } from '../../scripts/sfc-ts-resolver'

registerSfcTsResolver()

const repoRoot = resolve(import.meta.dirname, '../..')

/** 拷贝 pdfjs 的 CMap / 标准字体 / wasm 资源到 worker 产物同级目录，供离线环境通过 `pdfResourceUrl` 加载 */
const copyPdfjsAssets = (): Plugin => ({
  name: 'copy-pdfjs-assets',
  writeBundle() {
    const pdfjsDir = resolve(import.meta.dirname, 'node_modules/pdfjs-dist')
    const outDir = resolve(import.meta.dirname, 'dist/components/file-viewer/previewers')
    for (const dir of ['cmaps', 'standard_fonts', 'wasm']) {
      cpSync(resolve(pdfjsDir, dir), resolve(outDir, dir), { recursive: true })
    }
  }
})

/** 将 pdfjs 的 jbig2 / openjpeg wasm 内联为 base64 懒加载 JS chunk，消除外部 .wasm / MIME / CSP 依赖 */
const inlinePdfjsWasm = (): Plugin => ({
  name: 'inline-pdfjs-wasm',
  transform(_code, id) {
    const name = /[\\/]pdf-wasm-(jbig2|openjpeg)\.ts$/.exec(id)?.[1]
    if (!name) return
    const wasm = readFileSync(
      resolve(import.meta.dirname, `node_modules/pdfjs-dist/wasm/${name}.wasm`)
    ).toString('base64')
    return {
      code: [
        "import './pdf-polyfill'",
        `const BASE64 = '${wasm}'`,
        'let cache = null',
        'export async function loadWasm() {',
        '  cache ??= Uint8Array.fromBase64(BASE64)',
        '  return cache.slice()',
        '}',
        ''
      ].join('\n'),
      map: null
    }
  }
})

export default defineConfig({
  // 仅供 Vitest 编译 SFC；`vp pack` 使用下方 pack.plugins
  plugins: [vue(), vueJsx()],
  css: { preprocessorOptions: { scss: { importers: [new NodePackageImporter(repoRoot)] } } },
  resolve: { conditions: ['veltra-dev', 'module', 'import', 'browser', 'default'] },
  run: { tasks: { build: { command: 'vp pack', cache: { output: ['dist/**'] } } } },
  test: { include: ['src/**/*.test.ts'], globals: true },
  pack: [
    {
      entry: ['src/index.ts', 'src/install.ts', 'src/style.ts', 'src/components/**/style.ts'],
      platform: 'browser',
      unbundle: true,
      sourcemap: true,
      treeshake: {
        moduleSideEffects: [
          { test: /\/components\/(?:.+\/)?style\.ts$/, sideEffects: true },
          { test: /pdf-polyfill\.ts$/, sideEffects: true }
        ]
      },
      deps: { alwaysBundle: ['@veltra/ofd-core', '@veltra/ui-shared'], onlyBundle: false },
      dts: { generator: 'tsrs', tsrs: { runExternalCode: true } },
      css: {
        inject: true,
        preprocessorOptions: { scss: { importers: [new NodePackageImporter(repoRoot)] } }
      },
      plugins: [inlinePdfjsWasm(), unpluginVue({ isProduction: true }), unpluginVueJsx()]
    },
    // pdf worker 单文件产物：须在主构建（clean dist）之后执行，故关闭 clean
    {
      entry: ['src/components/file-viewer/previewers/pdf-worker-wrapper.ts'],
      platform: 'browser',
      sourcemap: true,
      clean: false,
      dts: false,
      outDir: 'dist/components/file-viewer/previewers',
      outputOptions: { entryFileNames: 'pdf-worker-wrapper.js' },
      treeshake: {
        moduleSideEffects: [{ test: /pdf-(polyfill|worker-wrapper)/, sideEffects: true }]
      },
      deps: { alwaysBundle: [/^pdfjs-dist\//, 'pdfjs-dist'], onlyBundle: false },
      plugins: [copyPdfjsAssets()]
    }
  ]
})
