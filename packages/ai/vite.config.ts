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
  run: { tasks: { build: { command: 'vp pack', cache: { output: ['dist/**'] } } } },
  test: { include: ['src/**/*.test.ts'], globals: true },
  pack: {
    entry: ['src/index.ts', 'src/chat/index.ts', 'src/style.ts', 'src/components/**/style.ts'],
    platform: 'browser',
    unbundle: true,
    sourcemap: true,
    treeshake: {
      moduleSideEffects: [{ test: /\/components\/[^/]+\/style\.ts$/, sideEffects: true }]
    },
    dts: { generator: 'tsrs', tsrs: { runExternalCode: true } },
    css: {
      inject: true,
      preprocessorOptions: { scss: { importers: [new NodePackageImporter(repoRoot)] } }
    },
    plugins: [unpluginVue({ isProduction: true })]
  }
})
