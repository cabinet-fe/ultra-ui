import { resolve } from 'node:path'

import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import { NodePackageImporter } from 'sass-embedded'
import unpluginVue from 'unplugin-vue/rolldown'
import { defineConfig } from 'vite-plus'

import { registerSfcTsResolver } from '../../scripts/sfc-ts-resolver'

registerSfcTsResolver()

const repoRoot = resolve(import.meta.dirname, '../..')

export default defineConfig({
  // 仅供 Vitest 编译 SFC/TSX（测试经 veltra-dev 拉入 desktop 源码）；`vp pack` 用 pack.plugins
  plugins: [vue(), vueJsx()],
  css: { preprocessorOptions: { scss: { importers: [new NodePackageImporter(repoRoot)] } } },
  resolve: { conditions: ['veltra-dev', 'module', 'import', 'browser', 'default'] },
  run: {
    tasks: {
      build: { command: 'vp pack && bun scripts/build-workers.ts', cache: { output: ['dist/**'] } }
    }
  },
  test: {
    include: ['src/**/*.test.ts'],
    setupFiles: ['src/components/sheet/__test__/grid-setup.ts'],
    globals: true,
    server: {
      deps: {
        // infinitable 需内联进 Vitest 模块图，避免 node 按 development 条件解析到 TS 源码
        inline: ['infinitable']
      }
    }
  },
  pack: {
    // worker 经 new Worker(new URL()) 引用，必须列为 entry 才进 dist，随后由 scripts/build-workers.ts 自包含打包
    entry: [
      'src/index.ts',
      'src/components/sheet/style.ts',
      'src/components/sheet/popups/import.worker.ts',
      'src/tools/export.worker.ts'
    ],
    platform: 'browser',
    unbundle: true,
    treeshake: {
      moduleSideEffects: [{ test: /\/components\/sheet\/style\.ts$/, sideEffects: true }]
    },
    dts: { generator: 'tsrs', tsrs: { runExternalCode: true } },
    css: {
      inject: true,
      preprocessorOptions: { scss: { importers: [new NodePackageImporter(repoRoot)] } }
    },
    plugins: [unpluginVue({ isProduction: true })]
  }
})
