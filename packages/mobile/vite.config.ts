import { resolve } from 'node:path'

import { NodePackageImporter } from 'sass-embedded'
import unpluginVue from 'unplugin-vue/rolldown'
import { defineConfig } from 'vite-plus'

import { registerSfcTsResolver } from '../../scripts/sfc-ts-resolver'

registerSfcTsResolver()

const repoRoot = resolve(import.meta.dirname, '../..')

export default defineConfig({
  run: { tasks: { build: { command: 'vp pack', cache: { output: ['dist/**'] } } } },
  pack: {
    // `_internal/overlay-container` 被宿主深路径直接引用，必须列为独立 entry 避免 export 被摇掉
    entry: [
      'src/index.ts',
      'src/components/**/style.ts',
      'src/components/_internal/overlay-container.ts'
    ],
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
