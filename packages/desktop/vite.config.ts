import { cpSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import { NodePackageImporter } from 'sass-embedded'
import unpluginVueJsx from 'unplugin-vue-jsx/rolldown'
import unpluginVue from 'unplugin-vue/rolldown'
import type { Plugin } from 'vite-plus'
import { defineConfig } from 'vite-plus'

const repoRoot = resolve(import.meta.dirname, '../..')

/** 拷贝 pdfjs 的 CMap / 标准字体 / wasm 解码资源到 worker 产物同级目录，随 dist 分发；
 *  使用方经 `pdfResourceUrl` 指向该目录即可启用中文 CMap、标准字体与 ICC 色彩空间（离线环境不可用 CDN） */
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

/** 把 pdfjs 的 jbig2 / openjpeg wasm 编成自包含懒加载 JS chunk。
 *  源码态经 `?url` 由 Vite 拉取二进制，打包态在 transform 阶段替换为内联 base64：
 *  产物零外部资源依赖，兼容 Vite / Webpack / Rspack，也不受 .wasm MIME 与 CSP connect-src 限制。 */
const inlinePdfjsWasm = (): Plugin => ({
  name: 'inline-pdfjs-wasm',
  transform(_code, id) {
    const name = /[\\/]pdf-wasm-(jbig2|openjpeg)\.ts$/.exec(id)?.[1]
    if (!name) return
    const wasm = readFileSync(
      resolve(import.meta.dirname, `node_modules/pdfjs-dist/wasm/${name}.wasm`)
    ).toString('base64')
    // 整模块替换为生成代码，无对应源码映射；返回 map: null 避免 rolldown 报 SOURCEMAP_BROKEN
    return {
      code: [
        // 首条 import：保证 Uint8Array.fromBase64 在 Chrome 102 等环境可用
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

const config = {
  // 仅供 Vitest 编译 SFC；`vp pack` 使用下方 pack.plugins。
  plugins: [vue(), vueJsx()],
  css: { preprocessorOptions: { scss: { importers: [new NodePackageImporter(repoRoot)] } } },
  resolve: { conditions: ['veltra-dev', 'module', 'import', 'browser', 'default'] },

  run: { tasks: { build: { command: 'vp pack', cache: { output: ['dist/**'] } } } },

  // 默认 node；需要 DOM 的测试文件在文件头加 // @vitest-environment happy-dom
  test: { include: ['src/**/*.test.ts'], globals: true, environment: 'node', fsModuleCache: true },

  pack: [
    {
      entry: ['src/index.ts', 'src/install.ts', 'src/style.ts', 'src/components/**/style.ts'],
      platform: 'browser',
      format: ['esm'],
      unbundle: true,
      sourcemap: true,
      clean: true,
      treeshake: {
        moduleSideEffects: [
          { test: /\/components\/[^/]+\/style\.ts$/, sideEffects: true },
          // polyfill 靠 import 副作用补 API，禁止被丢弃（内联 wasm chunk 首行同样依赖它）
          { test: /pdf-polyfill\.ts$/, sideEffects: true }
        ]
      },
      deps: {
        alwaysBundle: [/^@codemirror\//, /^@lezer\//, 'style-mod', '@veltra/ofd-core'],
        onlyBundle: false,
        neverBundle: [
          'vue',
          '@veltra/utils',
          '@veltra/compositions',
          '@veltra/directives',
          '@veltra/styles',
          '@veltra/icons',
          /^infinitable(\/|$)/,
          '@cat-kit/core',
          '@lexical/history',
          '@lexical/html',
          '@lexical/link',
          '@lexical/list',
          '@lexical/rich-text',
          '@lexical/selection',
          '@lexical/utils',
          'codemirror',
          'docx-preview',
          'lexical',
          'pdfjs-dist'
        ]
      },
      // SFC 声明必须走 vue-tsc 通道：默认 tsc 只认识 .ts，`.vue` 一个都不 emit，
      // 根 d.ts 里 `./components/<name>/<name>.js` 于是全部悬空，宿主 skipLibCheck:false 报 TS7016。
      // skipTemplateCodegen：只产 Props/Emits/Exposed/Slots 声明，跳过模板 Volar 代码生成
      // （模板推断会往 d.ts 写 `__VLS_Elements` 等只在 vue-tsc 程序内存在的全局类型，宿主解析不了）。
      dts: { vue: { vueCompilerOptions: { skipTemplateCodegen: true } } },
      outputOptions: {
        // unbundle(preserveModules) 下 alwaysBundle 的外部依赖会输出到 dist/node_modules/...，
        // npm/bun pack 会强制忽略所有名为 node_modules 的目录导致发布产物断链。
        // 统一重定向到 _vendor/，并去掉 .bun 隐藏目录前缀，保留版本段避免多版本碰撞。
        entryFileNames(chunk) {
          const name = chunk.name
            .replace(/(^|\/)node_modules\/\.bun\/([^/]+)\/node_modules\//g, '$1_vendor/$2/')
            .replace(/(^|\/)node_modules(?=\/)/g, '$1_vendor')
          return `${name}.js`
        }
      },
      css: {
        inject: true,
        preprocessorOptions: { scss: { importers: [new NodePackageImporter(repoRoot)] } }
      },
      plugins: [inlinePdfjsWasm(), unpluginVue({ isProduction: true }), unpluginVueJsx()]
    },
    // pdf worker 单文件产物：polyfill + pdf.worker 内联，供 pdf-previewer 经
    // new Worker(new URL('./pdf-worker-wrapper.js', import.meta.url)) 以相对路径加载。
    // 须在主构建（clean dist）之后执行，故 clean 关闭；pdfjs-dist 仅在 worker 侧内联，
    // 主线程仍走 neverBundle 由消费方 bundler 接管。
    {
      entry: ['src/components/file-viewer/previewers/pdf-worker-wrapper.ts'],
      platform: 'browser',
      format: ['esm'],
      unbundle: false,
      sourcemap: true,
      clean: false,
      dts: false,
      outDir: 'dist/components/file-viewer/previewers',
      outputOptions: { entryFileNames: 'pdf-worker-wrapper.js' },
      // polyfill / wrapper 是纯副作用模块（补全局 API），禁止被 treeshake 丢弃
      treeshake: {
        moduleSideEffects: [{ test: /pdf-(polyfill|worker-wrapper)/, sideEffects: true }]
      },
      deps: { alwaysBundle: [/^pdfjs-dist\//, 'pdfjs-dist'], onlyBundle: false },
      plugins: [copyPdfjsAssets()]
    }
  ]
}

export default defineConfig(config as Parameters<typeof defineConfig>[0])
