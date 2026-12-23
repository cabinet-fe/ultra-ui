import { resolve } from 'node:path'

import { NodePackageImporter } from 'sass-embedded'
import { defineConfig } from 'vite-plus'

const repoRoot = resolve(import.meta.dirname, '../..')

export default defineConfig({
  run: { tasks: { build: { command: 'vp pack', cache: { output: ['dist/**'] } } } },
  pack: {
    entry: ['src/index.ts', 'src/**/style.ts'],
    platform: 'browser',
    unbundle: true,
    sourcemap: true,
    dts: true,
    css: {
      inject: true,
      preprocessorOptions: { scss: { importers: [new NodePackageImporter(repoRoot)] } }
    }
  }
})
