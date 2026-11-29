import { cpSync } from 'node:fs'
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
 *  使用方经 `pdfResourceUrl` 指向该目录即可启用中文 CMap 与 JPEG2000 解码（离线环境不可用 CDN） */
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

const config = {
  // 仅供 Vitest 编译 SFC；`vp pack` 使用下方 pack.plugins。
  plugins: [vue(), vueJsx()],
  css: { preprocessorOptions: { scss: { importers: [new NodePackageImporter(repoRoot)] } } },
  resolve: { conditions: ['veltra-dev', 'module', 'import', 'browser', 'default'] },
  // Vitest 走 SSR 解析；不写这里时运行时 import 不会带上 veltra-dev，`.ts` 子路径落到不存在的 dist。
  ssr: { resolve: { conditions: ['veltra-dev', 'module', 'import', 'browser', 'default'] } },

  // eager 声明会把整包源码放进一个 tsc program，默认堆在 desktop 上不够。
  run: {
    tasks: {
      build: {
        command: 'NODE_OPTIONS=--max-old-space-size=8192 vp pack',
        cache: { output: ['dist/**'] }
      }
    }
  },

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
        moduleSideEffects: [{ test: /\/components\/[^/]+\/style\.ts$/, sideEffects: true }]
      },
      deps: {
        alwaysBundle: [
          /^@codemirror\//,
          /^@lezer\//,
          'style-mod',
          '@veltra/ofd-core',
          '@veltra/ui-shared',
          /^@veltra\/ui-shared(\/|$)/
        ],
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
      // 子路径带 .ts / .vue 后缀，只有 veltra-dev 指向源码；默认条件会落到不存在的 dist 文件，声明无法内联。
      inputOptions: {
        resolve: { conditionNames: ['veltra-dev', 'module', 'import', 'browser', 'default'] }
      },
      // eager：ui-shared 源文件不在本包 rootDir 内，按文件惰性 emit 会得到空声明。
      // resolver tsc：沿 tsconfig customConditions 把类型解析到 ui-shared 源码再打进声明。
      dts: { eager: true, resolver: 'tsc' },
      css: {
        inject: true,
        preprocessorOptions: { scss: { importers: [new NodePackageImporter(repoRoot)] } }
      },
      plugins: [unpluginVue({ isProduction: true }), unpluginVueJsx()]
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
