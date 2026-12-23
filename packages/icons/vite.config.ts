import unpluginVue from 'unplugin-vue/rolldown'
import { defineConfig } from 'vite-plus'

import { registerSfcTsResolver } from '../../scripts/sfc-ts-resolver'

registerSfcTsResolver()

export default defineConfig({
  run: {
    tasks: {
      build: {
        command: 'bun run icons:gen && bun run icons:build-vue',
        cache: { output: ['dist/**'] }
      }
    }
  },
  pack: {
    entry: ['src/index.ts', 'src/normal.ts', 'src/colorful.ts'],
    platform: 'browser',
    unbundle: true,
    sourcemap: true,
    dts: { generator: 'tsrs', tsrs: { runExternalCode: true } },
    plugins: [unpluginVue({ isProduction: true })]
  }
})
